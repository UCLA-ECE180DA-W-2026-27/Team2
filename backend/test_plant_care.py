
import unittest
from unittest.mock import patch, Mock
import plant_care


class TestPlantCare(unittest.TestCase):

    def setUp(self):
        plant_care.species_cache.clear()
        plant_care.rate_limit_until = 0

    @patch("plant_care.requests.get")
    def test_cache(self, mock_get):
        response = Mock()
        response.status_code = 200
        response.ok = True

        response.json.return_value = {
            "id": 8759,
            "common_name": "tomato",
            "scientific_name": ["Solanum lycopersicum"],
            "watering": "Average",
            "sunlight": ["Full sun"]
        }

        mock_get.return_value = response

        first = plant_care.fetch_perenual_requirements(8759)
        second = plant_care.fetch_perenual_requirements(8759)

        self.assertEqual(first, second)
        self.assertEqual(mock_get.call_count, 1)

    @patch("plant_care.requests.get")
    def test_rate_limit(self, mock_get):
        response = Mock()
        response.status_code = 429
        response.headers = {}

        mock_get.return_value = response

        with self.assertRaises(plant_care.PlantDataUnavailable):
            plant_care.fetch_perenual_requirements(8759)

        with self.assertRaises(plant_care.PlantDataUnavailable):
            plant_care.fetch_perenual_requirements(8759)

        self.assertEqual(mock_get.call_count, 1)


if __name__ == "__main__":
    unittest.main()
