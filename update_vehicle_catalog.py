"""Refresh Turbo-Search's vehicle catalog from FuelEconomy.gov.

Run: python3 update_vehicle_catalog.py
"""

import csv
import io
import json
import urllib.request
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path


SOURCE_URL = "https://www.fueleconomy.gov/feg/epadata/vehicles.csv.zip"
ENGINE_FIELDS = (
    "displ",
    "cylinders",
    "tCharger",
    "sCharger",
    "atvType",
    "fuelType",
    "evMotor",
    "eng_dscr",
)


def main():
    with urllib.request.urlopen(SOURCE_URL, timeout=60) as response:
        archive_bytes = response.read()

    vehicles = defaultdict(lambda: defaultdict(lambda: defaultdict(set)))
    with zipfile.ZipFile(io.BytesIO(archive_bytes)) as archive:
        info = archive.getinfo("vehicles.csv")
        source_date = date(*info.date_time[:3]).isoformat()
        with archive.open(info) as source:
            rows = csv.DictReader(io.TextIOWrapper(source, encoding="utf-8-sig", newline=""))
            for row in rows:
                make, model, year = (row[key].strip() for key in ("make", "model", "year"))
                if not make or not model or not year.isdigit():
                    raise ValueError(f"Invalid vehicle identity in record {row['id']}")
                if row["tCharger"] not in ("", "T") or row["sCharger"] not in ("", "S"):
                    raise ValueError(f"Unknown forced-induction value in record {row['id']}")
                vehicles[make][model][year].add(tuple(row[key] for key in ENGINE_FIELDS))

    if not vehicles:
        raise ValueError("The downloaded catalog contains no vehicles")

    catalog = {
        make: {
            model: {
                year: sorted(engines)
                for year, engines in years.items()
            }
            for model, years in models.items()
        }
        for make, models in vehicles.items()
    }
    years = [
        int(year)
        for models in catalog.values()
        for model_years in models.values()
        for year in model_years
    ]
    result = {
        "source": "https://www.fueleconomy.gov/feg/ws/",
        "sourceUpdated": source_date,
        "makeCount": len(catalog),
        "modelCount": sum(len(models) for models in catalog.values()),
        "minYear": min(years),
        "maxYear": max(years),
        "vehicles": catalog,
    }
    output = Path(__file__).with_name("vehicle-catalog.json")
    output.write_text(json.dumps(result, separators=(",", ":"), sort_keys=True), encoding="utf-8")
    print(
        f"Wrote {result['makeCount']} makes and {result['modelCount']} model names "
        f"for {result['minYear']}-{result['maxYear']} to {output}"
    )


if __name__ == "__main__":
    main()
