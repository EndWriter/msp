import pandas as pd
import numpy as np

# =====================================================
# We create the target for our training, and data that predicts the future
# =====================================================

def experiment(df,period):
    df = df.sort_values(['country', 'observation_date'])

    df['cluster_prediction'] = df.groupby('country')['new_cases_category'].shift(period)  # Décalage de 7 jours
    df['cluster_prediction'] = (df['cluster_prediction'] == 'Cluster').astype(int)  # 1 si cluster, 0 sinon
    df = df.dropna(subset=['cluster_prediction'])  # Supprime les dernières lignes où il n'y a pas de futur
    df.drop(columns=['observation_date'], inplace=True)

    # print(df.head())
    return df
    
    # df['future_cases'] = df.groupby('country')['total_cases'].shift(-30)
    # df['infected_next_week'] = (df['future_cases'] > df['total_cases']).astype(int)
    # df = df.dropna(subset=['infected_next_week'])

# =====================================================
# We create smoothed data such as the average of 7 day
# =====================================================

    # df['new_cases_7d_avg'] = df.groupby('country')['new_cases'].rolling(7, min_periods=1).mean().reset_index(0, drop=True)