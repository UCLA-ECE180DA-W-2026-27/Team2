
import os
import requests
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

api_key = os.environ["PERENUAL_API_KEY"]

species_id = 2759

url = (
    f"https://perenual.com/api/v2/"
    f"species/details/{species_id}"
)

response = requests.get(
    url,
    params={"key": api_key},
    timeout=20
)

print("HTTP status:", response.status_code)

try:
    data = response.json()
except ValueError:
    print("Response is not JSON.")
    print(response.text[:500])
    raise SystemExit(1)

if not response.ok:
    print("API error:", data)
    raise SystemExit(1)

if not isinstance(data, dict):
    print("Unexpected response:", data)
    raise SystemExit(1)

fields = [
    "common_name",
    "scientific_name",
    "watering",
    "watering_general_benchmark",
    "sunlight",
    "sunlight_duration",
    "soil",
    "soil_ph",
    "temperature",
]

for field in fields:
    print(f"{field}: {data.get(field)}")

print("\nAvailable fields:")
print(list(data.keys()))
