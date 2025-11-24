import pandas as pd
from datetime import datetime
import os

# ========================================
# LOCATIONS DATAFRAME
# ========================================

def check_and_update_locations_referentiel():
    """Check and update the referentiel locations dataframe"""

    # Define final columns
    final_columns_locations = [
        "iso_code","city","province_state","country","latitude","longitude","combined_key","population"
    ]

    # Create an empty referentiel
    df_referentiel_locations = pd.DataFrame(columns=final_columns_locations)
    print("New locations referentiel created")

    try: 
        # Retrieve the contents of the locations CSV in memory
        df_temp_locations = pd.read_pickle("/app/etl/locations/temp_data.pkl")
        print("Temporary data loaded from temp_data.pkl") 

        # Map columns to final names
        column_mapping = {
            "iso3": "iso_code",
            "Admin2": "city",
            "Province_State": "province_state",
            "Country_Region": "country",
            "Lat": "latitude",
            "Long_": "longitude",
            "Combined_Key": "combined_key",
            "Population": "population"
        }

        df_temp_locations = df_temp_locations.rename(columns=column_mapping)

        # Keep only the final columns
        df_temp_locations = df_temp_locations.reindex(columns=final_columns_locations)

        # Concatenate with the referentiel locations dataframe
        df_locations = pd.concat([df_referentiel_locations, df_temp_locations], ignore_index=True)

        # Save the referentiel locations dataframe
        df_locations.to_pickle("/app/etl/locations/df_locations.pkl")
        print("Referentiel locations updated and saved to df_locations.pkl")
        # print(df_locations.info())

    except FileNotFoundError:
        print("No temporary data found. Please run get_csv_loc.py first.")
    except Exception as e: 
        print(f"Error: {e}")

# ========================================
# EXOGENOUS VARIABLES DATAFRAME
# ========================================

def check_and_update_exogenous_variables_referentiel():
    """Check and update the exogenous variables referentiel"""

    # Define final columns
    final_columns_exogenous_variables = [
        "iso_code","hospital_beds_per_1K","health_expenses_per_inhabitant","physicians_per_1K","population_density_per_km2","median_age"
    ]

    # Create an empty referentiel
    df_referentiel_exogenous_variables = pd.DataFrame(columns=final_columns_exogenous_variables)
    print("New exogenous variables referentiel created")

    try: 
        # Retrieve the contents of the exogenous variables CSV in memory
        df_temp_exogenous_variables = pd.read_pickle("/app/etl/locations/temp_clean_exogenous_variables.pkl")
        print("Temporary data loaded from 'temp_clean_exogenous_variables.pkl'") 

        # Map columns to final names
        column_mapping = {
            "iso_code":"iso_code",
            "hospital_beds_per_1K":"hospital_beds_per_1K",
            "health_expenses":"health_expenses_per_inhabitant",
            "physicians_per_1K":"physicians_per_1K",
            "population_density":"population_density_per_km2",
            "median_age":"median_age"
        }

        df_temp_exogenous_variables = df_temp_exogenous_variables.rename(columns=column_mapping)

        # Keep only the final columns
        df_temp_exogenous_variables = df_temp_exogenous_variables.reindex(columns=final_columns_exogenous_variables)

        # Concatenate with the referentiel dataframe
        df_exogenous_variables = pd.concat([df_referentiel_exogenous_variables, df_temp_exogenous_variables], ignore_index=True)

        # Save the referentiel exogenous_variables dataframe
        df_exogenous_variables.to_pickle("/app/etl/locations/df_exogenous_variables.pkl")
        print("Referentiel exogenous_variables updated and saved to df_exogenous_variables.pkl")
        # print(df_exogenous_variables.info())

    except FileNotFoundError:
        print("No temporary data found. Please run get_csv_loc.py first.")
    except Exception as e: 
        print(f"Error: {e}")

# ========================================
# WHO REGIONS DATAFRAME
# ========================================

def check_and_update_who_regions_referentiel():
    """Check and update the referentiel WHO regions dataframe"""
    
    # Define final columns
    final_columns_who_regions = [
        "iso_code","who_region"
    ]

    # Create an empty referentiel
    df_referentiel_who_regions = pd.DataFrame(columns=final_columns_who_regions)
    print("New WHO Regions referentiel created")

    try:
        # Retrieve the contents of the CSV in memory
        df_temp_who_regions = pd.read_pickle("/app/etl/locations/temp_who_regions.pkl")
        print("Temporary WHO Regions data loaded from temp_who_regions.pkl")

        # Map columns to final names
        column_mapping_who = {
            "iso3": "iso_code",
            "who_region": "who_region"
        }
        df_temp_who_regions = df_temp_who_regions.rename(columns=column_mapping_who)

        # Keep only the final columns
        df_temp_who_regions = df_temp_who_regions.reindex(columns=final_columns_who_regions)

        # Concatenate with the referentiel WHO regions dataframe
        df_who_regions = pd.concat([df_referentiel_who_regions, df_temp_who_regions], ignore_index=True)    

        # Save the referentiel WHO regions dataframe
        df_who_regions.to_pickle("/app/etl/locations/df_who_regions.pkl")
        print("Referentiel WHO Regions updated and saved to df_who_regions.pkl")
        # print(df_who_regions.info())

    except FileNotFoundError:
        print("No temporary WHO Regions data found. Please run get_csv_loc.py first.")
    except Exception as e: 
        print(f"Error: {e}")

# ======================================
# PIPELINE EXECUTION
# ======================================

if __name__ == "__main__":
    # Execute the function to check and update the locations referentiel
    check_and_update_locations_referentiel()

    # Execute the function to check and update the exogenous variables referentiel
    check_and_update_exogenous_variables_referentiel()
    
    # Execute the function to check and update the WHO regions referentiel
    check_and_update_who_regions_referentiel()    
