from django.utils import timezone
from msp_backend.models import Pandemic, CountryInfrastructure, Location, Files, ObservationData
import json
import pandas as pd

# Create data for covid_19 in pandemic, source and file table 
def import_database():

    # -----------------------------
    # CLEAN DATABASE
    # -----------------------------

    ObservationData.objects.all().delete()
    Location.objects.all().delete()
    CountryInfrastructure.objects.all().delete()
    Files.objects.all().delete()
    Pandemic.objects.all().delete()

    # -----------------------------
    # IMPORT PANDEMIC DATA
    # -----------------------------

    pandemic = Pandemic.objects.create(
            pandemic_name='Covid-19',
            start_date='2019-12-01',
            pandemic_description='Global pandemic caused by SARS-CoV-2',
            pathogene_agent='virus',
            who_classification='pandemic',
            created_at=timezone.now(),
            updated_at=timezone.now(),
    )

    # source = DataSource.objects.create(
    #         source_name='Johns Hopkins University',
    #         source_url='https://github.com/CSSEGISandData/COVID-19/tree/master/csse_covid_19_data',
    #         source_type='Official',
    #         created_at=timezone.now(),
    #         updated_at=timezone.now(),
    # )

    # -----------------------------
    # IMPORT FILE DATA
    # -----------------------------

    file = Files.objects.create(
            file_name='full_clean_covid_19.json',
            source_name='Johns Hopkins University',
            source_url='https://github.com/CSSEGISandData/COVID-19/tree/master/csse_covid_19_data',
            source_type='Official',
            upload_date=timezone.now(),
            user_id=1,
    )

    # -----------------------------
    # IMPORT COUNTRY INFRASTRUCTURE DATA
    # -----------------------------

    # Adding country infrastructure data
    print("Import infrastructure data")

    with open("/app/etl/locations/full_clean_locations.json") as f:
        data_list = json.load(f)

        # Filter lines only "country level"
        filtered_data = [
            d for d in data_list
            if d.get("country") 
            and not d.get("province_state") 
            and not d.get("city")
            and any([
                d.get("median_age"),
                d.get("hospital_beds_per_1K"),
                d.get("population_density_per_km2"),
                d.get("health_expenses_per_inhabitant"),
                d.get("physicians_per_1K")
            ])
        ]

        print(f"{len(filtered_data)} lines for CountryInfrastructure")

        batch = [
            CountryInfrastructure(            
                country_name=d.get("country"),
                median_age=d.get("median_age"),
                hospital_beds_per_1K=d.get("hospital_beds_per_1K"),
                population_density_per_km2=d.get("population_density_per_km2"),
                health_expense_per_inhabitant=d.get("health_expenses_per_inhabitant"),
                physicians_per_1K=d.get("physicians_per_1K")
            ) 
            for d in filtered_data 
        ]
        # Bulk_create allows us to make a single SQL request for our entire batch instead of one per object
        CountryInfrastructure.objects.bulk_create(batch, batch_size=1000)

    print("Infrastructure data inserted")
    print("Inserting location data now")

    # -----------------------------
    # IMPORT LOCATION DATA
    # -----------------------------

    # Adding locations data
    print("Import locations data")

    country_map = {
        loc.country_name : loc.id
        for loc in CountryInfrastructure.objects.all()
    }

    batch_locations=[]
    missing_locations = []

    with open("/app/etl/locations/full_clean_locations.json") as f:
        data_list = json.load(f)

    for d in data_list:
        country=d.get('country')
        
        country_id=country_map.get(country)  
        
        if country_id is None and country:
            new_country, created = CountryInfrastructure.objects.get_or_create(country_name=country)
            country_map[country] = new_country.id
            country_id = new_country.id          
        
        if country_id is None:
            # ignore this location
            missing_locations.append((country, d.get('province_state'), d.get('city')))
            continue

        batch_locations.append(Location(
            country_id=country_id,
            province_state=d.get("province_state") or None,
            city=d.get("city") or None,
            iso_code=d.get("iso_code") or None,
            latitude=d.get("latitude"),
            longitude=d.get("longitude"),
            # Convert into an integer if it exists
            population=int(float(d.get("population"))) if d.get("population") else None,
            who_region=d.get("who_region") or None,
            created_at=timezone.now(),
            updated_at=timezone.now()
        ))
    
    # Insert locations by batch
    if batch_locations:
        Location.objects.bulk_create(batch_locations)

    print(f"{len(batch_locations)} locations inserted.")
    print("Inserting covid data now")

    # -----------------------------
    # Load all locations into memory to link it with covid_19 json
    # -----------------------------

    print("Loading location data")

    locations_map = {
        (loc.country_id, loc.province_state, loc.city): loc.id
        for loc in Location.objects.all()
    }
    print(f"{len(locations_map)} locations loaded.")
    print("Loading covid_19 data")

    # -----------------------------
    # IMPORT COVID-19 DATA
    # -----------------------------

    # Preparing batch
    batch_pandemic = []    

    with open("/app/etl/covid/full_clean_covid_19.json") as f:
        covid_data = json.load(f)
    
    print(f"{len(data_list)} lines in the JSON.")

    # Keeping idx as a value to keep track of the number of lines processed and putting it to 1 at the beginning
    for idx, data in enumerate(covid_data, 1):
        country = data.get('country')
        if country:
            country = country.title()
        province = data.get('province_state') or None
        city = data.get('city') or None

        # Our location has to be the same value as the values in locations_map        
        country_id = country_map.get(country)
        location_id = locations_map.get((country_id, province, city))

        # # Every 10 000 lines
        # if idx % 10000 == 0:
        #     print(f"{idx} lines inserted on {len(data_list)}...")

        if not location_id:
            missing_locations.append((country_id, province, city))
            continue

        # Create ObservationData object that will be inserted in the next step
        batch_pandemic.append(ObservationData(
            pandemic_id=pandemic.id,
            file_id=file.id,
            location_id=location_id,
            observation_date=data.get("observation_date") or None,
            # Replace by 0 if None or negative value
            new_cases = max(int(float(data.get("new_cases") or 0)), 0),
            new_deaths = max(int(float(data.get("new_deaths") or 0)), 0),
            total_cases = max(int(float(data.get("total_cases") or 0)), 0),
            total_deaths = max(int(float(data.get("total_deaths") or 0)), 0),
            total_recovered = max(int(float(data.get("total_recovered") or 0)), 0),
            active_cases= max(int(float(data.get("active_cases") or 0)), 0),
            incident_rate = max(float(data.get("incident_rate") or 0), 0),
            created_at=timezone.now(),
            updated_at=timezone.now(),
        ))

        # Insert by batch until the list is less than the batch size
        if len(batch_pandemic) >= 10000:
            ObservationData.objects.bulk_create(batch_pandemic, batch_size=10000)
            print(f"{idx} lines treated")
            batch_pandemic.clear()

    # Insert the rest in the end
    if batch_pandemic:
        ObservationData.objects.bulk_create(batch_pandemic, batch_size=10000)

    print(f"Finished import : {len(covid_data) - len(missing_locations)} inserted lines.")

    if missing_locations:
        print(f"{len(missing_locations)} locations not found, example : {missing_locations[:5]}")
        # Convertir en DataFrame pour pouvoir sauvegarder
        df_missing = pd.DataFrame(missing_locations, columns=["country", "province_state", "city"])

        # Sauvegarde en CSV
        df_missing.to_csv("/app/etl/locations/missing_locations.csv", index=False, encoding="utf-8")

        print("Missing locations saved to '/app/etl/locations/missing_locations.csv'")
    