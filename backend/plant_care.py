
import os
import requests
import time
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

load_dotenv(Path(__file__).resolve().parent / ".env")

species_cache = {}
rate_limit_until = 0

CACHE_SECONDS = 86400
COOLDOWN_SECONDS = 300


class PlantDataUnavailable(Exception):
    pass


def get_plant_requirements(species_id):
    supabase = create_client(
        os.environ["SUPABASE_URL"],
        os.environ["SUPABASE_SECRET_KEY"]
    )

    result = (
        supabase.table("plant_requirements")
        .select("*")
        .eq("perenual_id", species_id)
        .limit(1)
        .execute()
    )

    if result.data:
        return result.data[0]

    return None


def fetch_perenual_requirements(species_id):
    global rate_limit_until

    now = time.monotonic()

    if species_id in species_cache:
        cached_at, cached_plant = species_cache[species_id]

        if now - cached_at < CACHE_SECONDS:
            return cached_plant

    if now < rate_limit_until:
        raise PlantDataUnavailable(
            "Perenual API request limit reached. "
            "Please try again later."
        )

    api_key = os.environ["PERENUAL_API_KEY"]

    url = (
        "https://perenual.com/api/v2/"
        f"species/details/{species_id}"
    )

    try:
        response = requests.get(
            url,
            params={"key": api_key},
            timeout=20
        )
    except requests.RequestException:
        raise PlantDataUnavailable(
            "Unable to connect to Perenual."
        ) from None

    if response.status_code == 429:
        retry_after = response.headers.get("Retry-After", "")
        cooldown = COOLDOWN_SECONDS

        if retry_after.isdigit():
            cooldown = max(cooldown, int(retry_after))

        rate_limit_until = time.monotonic() + cooldown

        raise PlantDataUnavailable(
            "Perenual API request limit reached. "
            "Please try again later."
        )

    if response.status_code == 404:
        return None

    if not response.ok:
        raise PlantDataUnavailable(
            "Plant details are currently unavailable "
            "from Perenual."
        )

    try:
        plant = response.json()
    except ValueError:
        raise PlantDataUnavailable(
            "Invalid response from Perenual."
        ) from None

    if not isinstance(plant, dict):
        raise PlantDataUnavailable(
            "Unexpected plant data format."
        )

    if plant.get("id") != species_id:
        raise PlantDataUnavailable(
            "Unable to verify the requested species."
        )

    record = {
        "perenual_id": species_id,
        "common_name": plant.get("common_name"),
        "scientific_name": ", ".join(
            plant.get("scientific_name") or []
        ),
        "watering": plant.get("watering"),
        "sunlight": plant.get("sunlight"),
        "details": plant
    }

    species_cache[species_id] = (
        time.monotonic(),
        record
    )

    return record


def generate_recommendations(plant):
    tasks = []

    details = plant.get("details") or {}
    watering = plant.get("watering")
    sunlight = plant.get("sunlight") or []

    benchmark = details.get(
        "watering_general_benchmark"
    ) or {}

    interval = benchmark.get("value")
    unit = benchmark.get("unit")

    if watering:
        message = f"Watering requirements: {watering}."

        if interval and unit:
            interval = str(interval).strip('"')
            message += (
                f" Suggested watering interval: "
                f"{interval} {unit}."
            )

        message += " Check soil moisture before watering."

        tasks.append({
            "id": "watering",
            "category": "watering",
            "title": "Check watering needs",
            "description": message
        })

    if sunlight:
        tasks.append({
            "id": "sunlight",
            "category": "sunlight",
            "title": "Check sunlight exposure",
            "description": (
                "Suitable sunlight conditions: "
                + ", ".join(sunlight)
                + "."
            )
        })

    maintenance = details.get("maintenance")

    if maintenance:
        tasks.append({
            "id": "maintenance",
            "category": "maintenance",
            "title": "Review plant maintenance",
            "description": (
                f"Maintenance requirement: {maintenance}."
            )
        })

    return tasks


def get_plant_tasks(species_id):
    plant = get_plant_requirements(species_id)
    source = "supabase"

    if plant is None:
        plant = fetch_perenual_requirements(species_id)
        source = "perenual"

    if plant is None:
        return None

    return {
        "species_id": species_id,
        "common_name": plant.get("common_name"),
        "scientific_name": plant.get("scientific_name"),
        "source": source,
        "tasks": generate_recommendations(plant)
    }
