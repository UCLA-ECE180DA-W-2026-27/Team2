
import os
import requests
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

# Load private credentials
load_dotenv(Path(__file__).resolve().parent / ".env")

perenual_key = os.environ["PERENUAL_API_KEY"]

supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SECRET_KEY"]
)

# Bishop's hat — accessible on your Perenual plan
species_id = 2292

# Retrieve plant information
response = requests.get(
    f"https://perenual.com/api/v2/species/details/{species_id}",
    params={"key": perenual_key},
    timeout=20
)

response.raise_for_status()
plant = response.json()

benchmark = plant.get("watering_general_benchmark") or {}

# Format database record
record = {
    "perenual_id": species_id,
    "common_name": plant.get("common_name"),
    "scientific_name": ", ".join(
        plant.get("scientific_name") or []
    ),
    "watering": plant.get("watering"),
    "watering_interval": benchmark.get("value"),
    "sunlight": plant.get("sunlight"),
    "soil_ph_min": None,
    "soil_ph_max": None,
    "temperature_min": None,
    "temperature_max": None,
    "details": plant
}

# Save the record
result = (
    supabase.table("plant_requirements")
    .upsert(record, on_conflict="perenual_id")
    .execute()
)

print("Successfully imported:", plant.get("common_name"))
print("Database response:", result.data)
