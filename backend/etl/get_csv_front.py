import pandas as pd
import sys
import os
import subprocess

# ========================================
# GET NEW DATA CSV FILE FROM FRONTEND
# ========================================

def get_csv_from_front():
    """Get CSV file uploaded from Frontend"""

    file_name = 
    file_url = 

    try:
        # Read the CSV file directly 
        df_temp_uploaded_data = pd.read_csv()
        print(f"File '{file_name}' successfully loaded")
        print(df_temp_uploaded_data.info())

        # Save as a temporary dataframe for next steps
        df_temp_new_data.to_pickle("/app/etl/locations/temp_uploaded_data.pkl")
        print("Data saved in temp_data.pkl")    

    except Exception as e:
        print(f"Error loading file '{file_name}': {e}")

    return 
    