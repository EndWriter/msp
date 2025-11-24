import pandas as pd

# ======================================
# LOAD, CLEAN AND STANDARDIZE DATA - LOCATIONS + EXOGENOUS VARIABLES
# ======================================

def clean_locations():
    """Clean and standardize the locations dataframe"""

    # Load files
    locations = pd.read_pickle("/app/etl/locations/df_locations.pkl")
    print("File 'df_locations.pkl' loaded.")
    # print(locations.info())
    exogenous_variables = pd.read_pickle("/app/etl/locations/df_exogenous_variables.pkl")
    print("File 'df_exogenous_variables.pkl' loaded.")
    # print(exogenous_variables.info())

    # Remove records without essential geographic data
    locations = locations.dropna(subset=["iso_code","latitude","longitude","population"])

    # Change data type into 'integer' for population and 'float' for latitude and longitude
    locations["population"] = locations["population"].astype(int)
    locations["latitude"] = pd.to_numeric(locations["latitude"], errors="coerce")
    locations["longitude"] = pd.to_numeric(locations["longitude"], errors="coerce")

    # Standardize iso_code to uppercase
    locations["iso_code"] = locations["iso_code"].astype(str).str.strip().str.upper()
    exogenous_variables["iso_code"] = exogenous_variables["iso_code"].astype(str).str.strip().str.upper()

    # Remove special characters
    locations["country"] = locations["country"].str.replace(r"[^\w\s\-\(\)',]", "", regex=True)
    locations["province_state"] = locations["province_state"].str.replace(r"[^\w\s\-\(\)',]", "", regex=True)
    locations["city"] = locations["city"].str.replace(r"[^\w\s\-\(\)',]", "", regex=True)

    # Remove double spaces and leading/trailing spaces
    locations["country"] = locations["country"].str.replace(r'\s+', ' ', regex=True).str.strip()
    locations["province_state"] = locations["province_state"].str.replace(r'\s+', ' ', regex=True).str.strip()
    locations["city"] = locations["city"].str.replace(r'\s+', ' ', regex=True).str.strip()

    # Check duplicates in locations based on latitude and longitude
    loc_duplicates = locations[locations.duplicated(subset=["latitude", "longitude"], keep=False)]
    print(f"Number of duplicate records based on latitude and longitude: {len(loc_duplicates)}")
    if not loc_duplicates.empty:
        print(loc_duplicates)  

    # Remove duplicates in locations based on latitude and longitude
    locations = locations.drop_duplicates(subset=["latitude", "longitude"], keep="first")

    # # Check removed duplicates 
    # loc_duplicates = locations[locations.duplicated(subset=["latitude", "longitude"], keep=False)]
    # print(f"Number of duplicate records based on latitude and longitude after removing duplicates: {len(loc_duplicates)}")
    # if not loc_duplicates.empty:
    #     print(loc_duplicates)

    # Merge locations with exogenous_variables on column iso_code ONLY when 'province_state' is null = only on 'country' lines    
        # Separate 'country' lines from the others
    country_level = locations["province_state"].isna()
    country_lines = locations[country_level]
    other_lines = locations[~country_level]
        # Merge 
    country_lines = country_lines.merge(
        exogenous_variables[
            ["iso_code","hospital_beds_per_1K","health_expenses_per_inhabitant","physicians_per_1K","population_density_per_km2","median_age"]
        ], 
        on="iso_code", 
        how="left"
    )
        # Concatenate the different dfs
    locations = pd.concat([country_lines, other_lines], ignore_index=True)

    # #####
    # # ISO présents dans exogenous_variables mais absents de locations 
    # missing_iso_from_locations = exogenous_variables.loc[
    #     ~exogenous_variables["iso_code"].isin(locations["iso_code"])
    # ]
    # print(f"{len(missing_iso_from_locations)} iso_code non trouvés dans locations")

    # missing_iso_from_locations.to_csv("/app/etl/locations/unmatched_iso_from_locations.csv", index=False)
    # print("Fichier 'unmatched_iso_from_locations.csv' exporté avec succès.")
    # ##### 

    # print("Cleaned locations:")
    # print(locations.info())

    return locations

# ======================================
# LOAD, CLEAN AND STANDARDIZE DATA - WHO REGIONS
# ======================================

def clean_who_regions():
    """Clean and standardize the WHO regions dataframe"""

    # Load file
    who_regions = pd.read_pickle("/app/etl/locations/df_who_regions.pkl")
    print("File 'df_who_regions.pkl' loaded.")
    # print(who_regions.info())

    # Standardize iso_code to uppercase
    who_regions["iso_code"] = who_regions["iso_code"].str.upper()

    # Remove *, _, and other punctuation (keep -, spaces, apostrophes, parentheses, commas) in columns who_region, iso_code
    who_regions["who_region"] = who_regions["who_region"].str.replace(r"[^\w\s\-\(\)',]", "", regex=True).str.strip()
    who_regions["iso_code"] = who_regions["iso_code"].str.replace(r"[^\w\s\-\(\)',]", "", regex=True).str.strip()

    # Remove double spaces and leading/trailing spaces
    who_regions["who_region"] = who_regions["who_region"].str.replace(r'\s+', ' ', regex=True).str.strip()
    who_regions["iso_code"] = who_regions["iso_code"].str.replace(r'\s+', ' ', regex=True).str.strip()  

    # Check duplicates in who_regions based on iso_code
    who_duplicates = who_regions[who_regions.duplicated(subset=["iso_code"], keep=False)]
    print(f"Number of duplicate records in WHO regions based on iso_code: {len(who_duplicates)}")
    if not who_duplicates.empty:
        print(who_duplicates)

    # Remove duplicates in who_regions based on iso_code
    who_regions = who_regions.drop_duplicates(subset=["iso_code"], keep="first")

    # # Check removed duplicates
    # who_duplicates = who_regions[who_regions.duplicated(subset=["iso_code"], keep=False)]
    # print(f"Number of duplicate records in WHO regions based on iso_code after removing duplicates: {len(who_duplicates)}")
    # if not who_duplicates.empty:
    #     print(who_duplicates)

    # Remove " (WHO)" from column who_region if exists
    who_regions["who_region"] = who_regions["who_region"].str.replace(" (WHO)", "", regex=False)
    print("Cleaned WHO regions:")
    print(who_regions["who_region"].unique())  

    # print("Cleaned WHO regions:")
    # print(who_regions.info())

    return who_regions

# # ======================================
# # WHO REGION MAPPING
# # ======================================

def who_region_mapping(locations, who_regions):
    """Map WHO regions to locations dataframe based on iso_code code"""

    # Merge locations with who_regions on iso_code
    locations = locations.merge(who_regions[["iso_code", "who_region"]], on="iso_code", how="left")

    # Check for countries without assigned WHO region
    if locations["who_region"].isna().sum() > 0:
        print("\nCountries without WHO region:")
        print(locations[locations["who_region"].isna()]["country"].unique())

    locations["country"] = locations["country"].replace("US", "United States of America")
    # Standardize country with word 1st letter in cap
    locations["country"] = locations["country"].str.title()

    print("Locations with WHO regions mapped:")
    print(locations.info())

    # Save cleaned file
    locations.to_csv("/app/etl/locations/full_clean_locations.csv", index=False, encoding="utf-8")
    locations.to_json("/app/etl/locations/full_clean_locations.json", orient="records", force_ascii=False)

    print(f"\n Cleaned locations file saved: full_clean_locations.csv")

    return locations

# ======================================
# PIPELINE EXECUTION
# ======================================

if __name__ == "__main__":
    locations = clean_locations()
    who_regions = clean_who_regions()
    locations = who_region_mapping(locations, who_regions)