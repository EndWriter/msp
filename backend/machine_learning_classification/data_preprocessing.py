import pandas as pd
import numpy as np
import pickle

def clean_nan_data(df: pd.DataFrame) -> pd.DataFrame:
    """Suppression ou remplacement des enregistrements avec des valeurs nulles"""
    df = df.dropna(subset=['population'])

    cols_to_fill = ['total_recovered', 'active_cases', 'median_age', 'population_density_per_km2', 'hospital_beds_per_1K', 'physicians_per_1K', 'health_expense_per_inhabitant']    
    for col in cols_to_fill:
        if col in df.columns:
            df[col] = df[col].fillna(df[col].median())

    return df

def date_split(df: pd.DataFrame) -> pd.DataFrame:
    """Split de la date en mois et jour de la semaine"""
    df['observation_date'] = pd.to_datetime(df['observation_date'])
    
    df['month'] = df['observation_date'].dt.month_name()
    df['day_of_week'] = df['observation_date'].dt.day_name()
    
    return df

def get_season(df: pd.DataFrame) -> pd.DataFrame:
    """Ajout d'une variable de saison"""
    def season(observation_date):
        month = observation_date.month
        day = observation_date.day
        if (month == 3 and day >= 21) or (month in [4, 5]) or (month == 6 and day <= 20):
            return 'spring'
        elif (month == 6 and day >= 21) or (month in [7, 8]) or (month == 9 and day <= 20):
            return 'summer'
        elif (month == 9 and day >= 21) or (month in [10, 11]) or (month == 12 and day <= 20):
            return 'autumn'
        else:
            return 'winter'
    
    df['season'] = df['observation_date'].apply(season)
    
    return df