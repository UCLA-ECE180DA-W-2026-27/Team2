import os
import requests
from pathlib import Path
from dotenv import load_dotenv

# Find the .env file inside backend/
env_path = Path(__file__).resolve().parent / ".env"

# Load the environment variables
load_dotenv(dotenv_path=env_path)

API_KEY = os.environ["PERENUAL_API_KEY"]

url = "https://perenual.com/api/v2/species-list"

response = requests.get(url, params={"key": API_KEY, "q": "tomato"}, timeout=20)

response.raise_for_status()

plants = response.json().get("data", [])

for plant in plants:
    print("ID:", plant.get("id"))
    print("Name:", plant.get("common_name"))
    print("Scientific:", plant.get("scientific_name"))
    print("Watering:", plant.get("watering"))
    print("Sunlight:", plant.get("sunlight"))
    print("--------------------")
