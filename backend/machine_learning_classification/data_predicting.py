from msp_backend.models import Files, ObservationData
from machine_learning_classification.data_preprocessing import clean_nan_data, date_split, get_season
from machine_learning_classification.data_discretization import get_discretization
from machine_learning_classification.data_experiment import experiment
from django.conf import settings

import os
import joblib
from itertools import product
import pandas as pd

# On charge le dernier file de la BDD
def get_last_uploaded_file():
    """Retourne le dernier fichier uploadé."""
    return Files.objects.order_by('-upload_date').first()

# On charge les données d'observation de ce fichier
def load_observation_data(file_id):
    """Charge les données d'observation liées à un fichier donné."""
    queryset = (
        ObservationData.objects
        .select_related("location__country")
        .filter(
            file_id=file_id,
            location__province_state__isnull=True
        )
        .values(
            "observation_date",
            "new_cases",
            "total_cases",
            "new_deaths",
            "total_deaths",
            "total_recovered",
            "active_cases",
            "incident_rate",
            "location__country__country_name",
            "location__country__hospital_beds_per_1K",
            "location__country__physicians_per_1K",
            "location__country__population_density_per_km2",
            "location__country__health_expense_per_inhabitant",
            "location__country__median_age",
            "location__population"
        )
    )
    df = pd.DataFrame(list(queryset))
    return df

def every_country_for_date(df):
    # On extrait chaque pays pour chaque date
    countries = df['location__country__country_name'].unique()
    dates = df['observation_date'].unique()

    # On crée un dataframe contenant chaque pays pour chaque date
    full_index = pd.MultiIndex.from_product([countries, dates], names=["country_name", "observation_date"])
    full_df = pd.DataFrame(index=full_index).reset_index()

    # On fusionne les deux dataframe
    df = pd.merge(full_df, df, how='left',
                        left_on=['country_name', 'observation_date'],
                        right_on=['location__country__country_name', 'observation_date'])
    
    # Après le merge, on remplit les valeurs manquantes
    df['new_cases'] = df['new_cases'].fillna(0)
    df['total_cases'] = df['total_cases'].fillna(0)
    df['new_deaths'] = df['new_deaths'].fillna(0)
    df['total_deaths'] = df['total_deaths'].fillna(0)
    df['active_cases'] = df['active_cases'].fillna(0)
    df['incident_rate'] = df['incident_rate'].fillna(0)

    df.drop(columns=['location__country__country_name'], inplace=True)

    # On renomme les colonnes nommées initialement par Django
    df.rename(columns={
        'country_name': 'country',
        'location__country__hospital_beds_per_1K': 'hospital_beds_per_1K',
        'location__country__physicians_per_1K': 'physicians_per_1K',
        'location__country__population_density_per_km2': 'population_density_per_km2',
        'location__country__health_expense_per_inhabitant': 'health_expense_per_inhabitant',
        'location__country__median_age': 'median_age',
        'location__population': 'population'
    }, inplace=True)

    df.sort_values(by=['country', 'observation_date'], inplace=True)

    # On remplit les données de country infrastructure des pays qui n'existaient pas pour certaines dates
    cols_to_fill = [
        'hospital_beds_per_1K',
        'physicians_per_1K',
        'population_density_per_km2',
        'health_expense_per_inhabitant',
        'median_age',
        'population'
    ]

    for col in cols_to_fill:
        df[col] = df.groupby('country')[col].transform('first')

    return df

# On charge le modèle de classification
def load_model(period, model_name=None):
    if model_name is None:
        model_name = f"random_forest_cluster{period}.pkl"
    """Charge le modèle de classification depuis le répertoire ML."""
    model_path = os.path.join(
        settings.BASE_DIR,
        'machine_learning_classification',
        model_name
    )
    return joblib.load(model_path)

# On charge l'encodeur
def load_encoder(period, file_name=None):
    """Charge l'encodeur depuis le répertoire ML."""
    if file_name is None:
        file_name = f"onehot_encoder{period}.pkl"
    model_path = os.path.join(
        settings.BASE_DIR,
        'machine_learning_classification',
        file_name
    )
    return joblib.load(model_path)

# On charge les colonnes utilisées lors de l'entraînement du modèle
def load_columns(period, file_name=None):
    """Charge les colonnes depuis le répertoire ML."""
    if file_name is None:
        file_name = f"columns{period}.pkl"
    model_path = os.path.join(
        settings.BASE_DIR,
        'machine_learning_classification',
        file_name
    )
    return joblib.load(model_path)

def encoding_data(df, encoder, columns_model):
    categorical_cols = [
        'season','month','day_of_week','incident_rate_category','new_cases_average_category',
        'population_category','total_cases_category','total_deaths_category','new_deaths_category','active_cases_category','total_recovered_category',
        'median_age_category','population_density_category','hospital_beds_per_1K_category','physicians_per_1K_category','health_expense_per_inhabitant_category'
    ]
    # We encode the CSV just like we trained our model
    df_encoded = encoder.transform(df[categorical_cols])
    df_encoded = pd.DataFrame(df_encoded, columns=encoder.get_feature_names_out(categorical_cols))

    # Colonnes numériques restantes
    numerical_cols = [c for c in df.columns if c not in categorical_cols]

    # Concaténer les colonnes numériques et encodées
    df_final = pd.concat([df[numerical_cols].reset_index(drop=True),
                          df_encoded.reset_index(drop=True)], axis=1)

    df_final = df_final.reindex(columns=columns_model, fill_value=0)
    print(df_final.columns)

    # Prediction
    df_final.drop(columns=['country','cluster_prediction','new_cases_category'], inplace=True)
    return df_final

def predict_clusters(df_final,df, model):
    predict = model.predict(df_final)
    df['cluster_prediction'] = predict
    df = df.groupby('country').tail(1).reset_index(drop=True)
    df=df[['country','cluster_prediction']]
    return df

def prediction_classification_pipeline(period):
    """Pipeline complet pour la classification ML."""
    last_file = get_last_uploaded_file()
    df = load_observation_data(last_file.id)
    df = every_country_for_date(df)
    model = load_model(period)
    encoder = load_encoder(period)
    columns_model = load_columns(period)
    df=clean_nan_data(df)
    df=date_split(df)
    df=get_season(df)
    df=get_discretization(df,period)
    df=experiment(df,period)
    df_final = encoding_data(df, encoder, columns_model)
    df = predict_clusters(df_final,df, model)
    return df