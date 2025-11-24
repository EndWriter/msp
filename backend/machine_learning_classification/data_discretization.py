import pandas as pd
import numpy as np

def get_discretization(df,period):

    # Discrétisation sur 'population' par échelle logarithmique et quartiles
    df['population'] = np.log10(df['population']) # Application d'une échelle logarithmique pour réduire les valeurs extrêmes
    
    labels = ['Very Small', 'Small', 'Medium', 'High']
    df['population_category'] = pd.qcut(
        df['population'],
        q=4,
        labels=labels
    )

    df['new_cases_average'] = df['new_cases'].rolling(window=period, min_periods=1).mean()

    # Discrétisation sur 'new_cases_average' par bins définis nous-même
    df['new_cases_average'] = np.log10(df['new_cases_average'] + 1)
    
    bins = [0, 0.5, 2, 4, float('inf')] # float('inf') permet de définir un nombre arbitrairement grand comme borne max
    labels = ['No new cases', 'Sporadic cases', 'Cluster', 'Spread']
    df['new_cases_average_category'] = pd.cut(
        df['new_cases_average'],
        bins=bins,
        labels=labels,
        include_lowest=True # le premier bin [0,10] exclut strictement les 0 (car pd.cut() est par défaut (a,b]) donc on utilise include_lowest=True pour les inclure
    )
    df = df.drop(columns=['new_cases_average'])
    
    # Discrétisation sur 'new_cases' par bins définis nous-même
    df['new_cases'] = np.log10(df['new_cases'] + 1)
    
    bins = [0, 0.5, 2, 4, float('inf')] # float('inf') permet de définir un nombre arbitrairement grand comme borne max
    labels = ['No new cases', 'Sporadic cases', 'Cluster', 'Spread']
    df['new_cases_category'] = pd.cut(
        df['new_cases'],
        bins=bins,
        labels=labels,
        include_lowest=True # le premier bin [0,10] exclut strictement les 0 (car pd.cut() est par défaut (a,b]) donc on utilise include_lowest=True pour les inclure
    )

    # Discrétisation sur 'total_cases' par seuils
    df['total_cases'] = np.log10(df['total_cases'] + 1)
    bins = [0, 2, 4, 5, 6, 8]
    labels = ['Very Small', 'Small', 'Medium', 'High','Very High']
    df['total_cases_category'] = pd.cut(
        df['total_cases'],
        bins=bins,
        labels=labels,
        include_lowest=True
    )

    print(df['total_cases'].describe())

    # Discrétisation sur 'new_deaths' par bins
    bins = [0, 1, 50, 500, float('inf')]                    
    labels = ['None', 'Small', 'Medium', 'High']
    df['new_deaths_category'] = pd.cut(
        df['new_deaths'],
        bins=bins,
        labels=labels,
        duplicates='drop',  # S'il y a beaucoup de 0
        include_lowest=True
    )

    # Discrétisation sur 'total_deaths' par seuils
    bins = [0, 100, 500, 5000, 50000, float('inf')] 
    labels = ['None', 'Low', 'Medium', 'High', 'Very High']  
    df['total_deaths_category'] = pd.cut(
        df['total_deaths'],
        bins=bins,
        labels=labels,
        duplicates='drop',
        include_lowest=True
    )

    # Discrétisation sur 'active_cases' par bins
    df['active_cases'] = np.log10(df['active_cases'] + 1)   # Ajoute 1 avant d'appliquer le logarithme pour gérer les valeurs zéro sans erreur (car log10(0) est indéfini)
    
    bins = [0, 1, 2.5, 4, float('inf')]                             
    labels = ['Very Small', 'Small', 'Medium', 'High']
    df['active_cases_category'] = pd.cut(
        df['active_cases'],
        bins=bins,
        labels=labels,
        duplicates='drop',
        include_lowest=True
    )

    # Discrétisation sur 'total_recovered' par bins
    df['total_recovered'] = np.log10(df['total_recovered'] + 1)

    bins = [0, 0.5, 2.5, 4, float('inf')]
    labels = ['Very Small', 'Small', 'Medium', 'High']
    df['total_recovered_category'] = pd.cut( 
        df['total_recovered'],
        bins=bins,
        labels=labels,
        duplicates='drop',
        include_lowest=True
    )

    # Discrétisation sur 'median_age'
    labels = ['Very Low', 'Low', 'Medium', 'High']
    df['median_age_category'] = pd.qcut(
        df['median_age'],
        q=4,
        labels=labels
    )

    # Discrétisation sur 'population_density_per_km2'
    bins = [0, 50, 100, 1000, 10000, float('inf')]    
    labels = ['Very Small', 'Small', 'Medium', 'High', 'Very High']
    df['population_density_category'] = pd.cut(
        df['population_density_per_km2'], 
        bins=bins, 
        labels=labels, 
        include_lowest=True
    )

    # Discrétisation sur 'hospital_beds_per_1K'
    bins = [0, 1.5, 4, 10, float('inf')]
    labels = ['Very Low', 'Low', 'Medium', 'High']
    df['hospital_beds_per_1K_category'] = pd.cut(
        df['hospital_beds_per_1K'], 
        bins=bins, 
        labels=labels, 
        include_lowest=True
    )

    # Discrétisation sur 'physicians_per_1K'
    labels = ['Very Low', 'Low', 'Medium', 'High']
    df['physicians_per_1K_category'] = pd.qcut(
        df['physicians_per_1K'],
        q=4,
        labels=labels
    )

    # Discrétisation sur 'health_expense_per_inhabitant'
    bins = [0, 100, 500, 1500, float('inf')]
    labels = ['Very Low', 'Low', 'Medium', 'High']
    df['health_expense_per_inhabitant_category'] = pd.cut(
        df['health_expense_per_inhabitant'], 
        bins=bins, 
        labels=labels, 
        include_lowest=True
    )

    # Discrétisation sur 'incident_rate'
    
    labels = ['Very Low', 'Low', 'Medium', 'High']
    df['incident_rate_category'] = pd.cut(
        df['incident_rate'],
        bins=4,
        labels=labels, 
        include_lowest=True
    )

    # Suppression des colonnes discrétisées
    df = df.drop(columns=[
        'incident_rate','population','total_recovered','active_cases','new_deaths','total_deaths','total_cases','new_cases','median_age','population_density_per_km2','hospital_beds_per_1K','physicians_per_1K','health_expense_per_inhabitant'
    ])
    # print(df.head())
    return df