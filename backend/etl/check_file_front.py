import pandas as pd
from datetime import datetime
import os

# ========================================
# NEW DATA DATAFRAME
# ========================================

def check_and_update_new_data_referentiel():
    """Check and update the new data referentiel dataframe"""
    # Define final columns
    final_columns_new_data = [
        "iso3","city","province_state","country_region","latitude","longitude","combined_key","population"
    ]

    # Create an empty referentiel
    df_referentiel_locations = pd.DataFrame(columns=final_columns_locations)
    print("New locations referentiel created")



