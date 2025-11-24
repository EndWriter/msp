import pandas as pd
import joblib
from sklearn.preprocessing import OneHotEncoder

def get_dummies(df,period):
    df = df.loc[:, ~df.columns.duplicated()] # Remove duplicated columns to ensure data integrity before encoding

    categorical_cols = [
        'season','month','day_of_week','incident_rate_category','new_cases_average_category',
        'population_category','total_cases_category','total_deaths_category','new_deaths_category','active_cases_category','total_recovered_category',
        'median_age_category','population_density_category','hospital_beds_per_1K_category','physicians_per_1K_category','health_expense_per_inhabitant_category'
    ]

    encoder = OneHotEncoder(drop='first', handle_unknown='ignore', sparse_output=False) # Quand on réutilise l'encoder qui a déjà été entrainé, on utilise handle_unknown au cas où il y ait de nouvelles colonnes que l'encoder ne connait pas -> il fera l'encodage mais toutes les valeurs seront 0
    df_encoded = encoder.fit_transform(df[categorical_cols])
    df_encoded = pd.DataFrame(df_encoded, columns=encoder.get_feature_names_out(categorical_cols))

    # Colonnes numériques restantes
    numerical_cols = [c for c in df.columns if c not in categorical_cols]

    # Concaténer colonnes numériques + encodées
    df = pd.concat(
        [df[numerical_cols].reset_index(drop=True),df_encoded.reset_index(drop=True)], 
        axis=1
    )

    # print(df.info())  # Vérification

    # Sauvegarde également de l'encodeur OneHot
    # on sauvegarde l'encodeur avec les dummies
    joblib.dump(encoder, f"./machine_learning_classification/onehot_encoder{period}.pkl")
    # on sauvegarde les noms de colonnes pour les recréer si on upload un fichier où elles n'existent pas
    training_columns=df.columns
    joblib.dump(training_columns, f"./machine_learning_classification/columns{period}.pkl")

    return df