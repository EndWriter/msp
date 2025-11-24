import os
import pickle
import pandas as pd
import numpy as np
from datetime import timedelta
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from sqlalchemy import create_engine
import logging

logger = logging.getLogger(__name__)

#,os modèles en pkl seront stockés dans le dossier 'models'
MODELS_BASE_PATH = os.path.join(
    os.path.dirname(__file__), '..', 'models'
)


class MortalityRatePredictionService:
    # constantes de périodicité (voir si plus tard on ajoute d'autres périodes)
    PERIODICITIES = {
        '7_days': 7,
        '3_months': 90,
    }
    
    #nos meilleurs features basées sur notebook
    BEST_FEATURES = [
        'new_cases', 'new_deaths', 'active_cases', 'incident_rate',
        'total_recovered', 'median_age', 'hospital_beds_per_1K', 'physicians_per_1K'
    ]
    #notre y qu'on vas calculer
    TARGET_COLUMN = 'mortality_rate'
    
    def __init__(self, db_config=None):
        # on sassure une connexion avec postgesql
        self.db_config = db_config or self._get_default_db_config()
    
    def _get_default_db_config(self):
        # récupère la config de la base de données depuis settings Django afin d'être connecté à la db
        # UTILISER .env PAR LA SUITE SVP
        from django.conf import settings
        db_config = settings.DATABASES.get('default', {})
        return {
            'user': db_config.get('USER', 'postgres'),
            'password': db_config.get('PASSWORD', 'password'),
            'host': db_config.get('HOST', 'localhost'),
            'port': db_config.get('PORT', '5432'),
            'database': db_config.get('NAME', 'msp_db'),
        }
    
    def _load_data_from_db(self):
        #charge data depuis db
        try:
            engine = create_engine(
                f"postgresql+psycopg2://{self.db_config['user']}:{self.db_config['password']}"
                f"@{self.db_config['host']}:{self.db_config['port']}/{self.db_config['database']}"
            )
            #notre requête SQL
            query = """
            SELECT
                od.*,
                c.country_name AS country,
                c."hospital_beds_per_1K",
                c."physicians_per_1K",
                c.health_expense_per_inhabitant,
                c.population_density_per_km2,
                c.median_age,
                l.latitude,
                l.longitude,
                l.province_state,
                l.population
            FROM observation_data AS od
            LEFT JOIN locations AS l
                ON od.location_id = l.id
            LEFT JOIN country_infrastructures AS c
                ON l.country_id = c.id
            WHERE l.province_state IS NULL
            AND l.city IS NULL;
            """
            
            df = pd.read_sql(query, engine)
            engine.dispose()
            return df
        # en cas d'erreur de charge
        except Exception as e:
            logger.error(f"erreur lors du chargement{str(e)}")
            raise
    


    # on prépare les données pour le ml
    def _prepare_data(self, df):
        #calcul du taux de mortalité en pourcentage
    #on fais attention au valeurs nulles et infinies et on multiplie par 100 pour avoir en POURCENTAGE
        df['mortality_rate'] = (df['total_deaths'] / df['total_cases'] * 100).fillna(0)
        df['mortality_rate'] = df['mortality_rate'].replace([np.inf, -np.inf], 0)
        df_clean = df.drop(columns=['total_deaths', 'total_cases'], errors='ignore')
        
        # conversion dates et tri pour pandas
        df_clean['observation_date'] = pd.to_datetime(df_clean['observation_date'])
        df_clean = df_clean.sort_values('observation_date').reset_index(drop=True)
        #verif rapide de non nulle pour faire ensuite une copie indé de notre dataframe
        df_clean = df_clean[df_clean['mortality_rate'].notna()].copy()
        
        logger.info(f"{len(df_clean)} lignes")
        return df_clean
    
    def _split_data(self, df_clean):
        # crée les données d'entraînement et de test comme dans le notebook
        # on utilise les 30 derniers jours pour le test
        last_date = df_clean['observation_date'].max()
        test_end_date = last_date - timedelta(days=30)
        test_start_date = test_end_date - timedelta(days=7)
        
        # données de test
        mask_test = (df_clean['observation_date'] >= test_start_date) & (df_clean['observation_date'] <= test_end_date)
        df_test = df_clean[mask_test].copy()
        X_test = df_test[self.BEST_FEATURES].dropna()
        y_test = df_test.loc[X_test.index, self.TARGET_COLUMN]
        
        # données d'entraînement pour chaque périodicité
        training_data = {}
        
        for periodicity_name, periodicity_days in self.PERIODICITIES.items():
            #calculer la fenêtre d'entraînement basée sur la périodicité
            # exemple: pour 7 jours, on prend 7 jours avant le début des tests
            window_start = test_start_date - timedelta(days=periodicity_days)
            # oon termine 1 jour avant le début des tests pour éviter le chevauchement
            window_end = test_start_date - timedelta(days=1)
            
            #masque pour filtrer les données dans cette fenêtre temporelle
            mask_train = (df_clean['observation_date'] >= window_start) & (df_clean['observation_date'] <= window_end)
            # on extrait les données d'entraînement pour cette période
            df_train = df_clean[mask_train].copy()

            # on sélectionne uniquement les features qu'on veut utiliser et supprime les valeurs manquantes
            X_train = df_train[self.BEST_FEATURES].dropna()
            # on cible notre Y
            y_train = df_train.loc[X_train.index, self.TARGET_COLUMN]

            # on stocke les données d'entraînement
            training_data[periodicity_name] = (X_train, y_train)
        
        # return des données d'entrainement
        return X_test, y_test, training_data, test_start_date, test_end_date
    
    #fonction pour entrainer le modèle
    def train_models(self):
        # entraîne les modèles pour chaque périodicité et les sauvegarde en pkl afin de gagner de temps de charge
        logger.info("début de l'entraînement")


        # créer le dossier s'il n'existe pas
        # Attention lolo si tu me mets le dossier dans le doc ignore je te monte en  l'air
        os.makedirs(MODELS_BASE_PATH, exist_ok=True)
        
        # charger et préparer les données
        df = self._load_data_from_db()
        df_clean = self._prepare_data(df)
        X_test, y_test, training_data, test_start_date, test_end_date = self._split_data(df_clean)
        
        #on verrif quon est dés données
        if len(X_test) == 0:
            raise ValueError(f"pas données, vérifiez la base donnée, n'oubliez pas de faire --make load--")
        
        results = {}
        
        for periodicity_name, (X_train, y_train) in training_data.items():
            logger.info(f"entraînement sur la périodicité = {periodicity_name}")
            
            # valider qu'on a suffisamment de données d'entraînement
            if len(X_train) == 0:
                raise ValueError(f"pas données, vérifiez la base donnée, n'oubliez pas de faire --make load--")
            
            # scaler les données mais seulement les X pas le YYYYYYY
            scaler = StandardScaler()
            X_train_scaled = scaler.fit_transform(X_train)
            X_test_scaled = scaler.transform(X_test)
            
            # on entraine le models
            # on reste sur n_jobs = -1 pour que le process ne soit pas trop long
            rf = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
            rf.fit(X_train_scaled, y_train)

            #métriques
            y_pred = rf.predict(X_test_scaled)
            r2 = r2_score(y_test, y_pred)
            mae = mean_absolute_error(y_test, y_pred)
            rmse = np.sqrt(mean_squared_error(y_test, y_pred))
            
            results[periodicity_name] = {
                'r2': r2,
                'mae': mae,
                'rmse': rmse,
                'n_train': len(X_train),
                'n_test': len(X_test),
            }
            logger.info(f"{periodicity_name}: r2={r2:.4f}, mae={mae:.6f}, rmse={rmse:.6f}")
            # save le modele
            self._save_model(periodicity_name, rf, scaler, y_train, X_train, y_test, X_test)
        
        logger.info("entraînement terminé")
        return results
    
    def _save_model(self, periodicity_name, rf, scaler, y_train, X_train, y_test, X_test):
        # sauvegarde le modèle, le scaler et les métadonnées en pkl
        model_data = {
            'model': rf,
            'scaler': scaler,
            'y_train': y_train,
            'X_train': X_train,
            'y_test': y_test,
            'X_test': X_test,
            'features': self.BEST_FEATURES,
            #afin de voir le dernier entrainement 
            # je pensais à une focntion qui vas automatiquement relancer notre entrainement si le dernier remonte à plus d'une durée fixée
            'trained_at': pd.Timestamp.now(),
        }
        model_path = os.path.join(MODELS_BASE_PATH, f'model_{periodicity_name}.pkl')
        with open(model_path, 'wb') as f:
            pickle.dump(model_data, f)
        
        logger.info(f"modèle enregisté {model_path}")
    
    def _load_model(self, periodicity_name):
        # charge le modèle et le scaler depuis le pkl
        model_path = os.path.join(MODELS_BASE_PATH, f'model_{periodicity_name}.pkl')
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"modèle non entrainé: {model_path}")
        with open(model_path, 'rb') as f:
            model_data = pickle.load(f)
        
        return model_data
    
    def predict_mortality_rate(self, periodicity_name, country_filter=None):
        # récupère les prédictions pour un pays et une périodicité donnés
        if periodicity_name not in self.PERIODICITIES:
            raise ValueError(f"périodicité invalide: {periodicity_name}. valides: {list(self.PERIODICITIES.keys())}")
        
        # charger le modèle
        model_data = self._load_model(periodicity_name)
        rf = model_data['model']
        scaler = model_data['scaler']
        y_test = model_data['y_test']
        X_test = model_data['X_test']

        # faire les prédictions
        X_test_scaled = scaler.transform(X_test)
        y_pred = rf.predict(X_test_scaled)
        
        # calculer les métriques
        r2 = r2_score(y_test, y_pred)
        mae = mean_absolute_error(y_test, y_pred)
        rmse = np.sqrt(mean_squared_error(y_test, y_pred))
        
        # résultat

        result = {
            'periodicity': periodicity_name,
            'predictions': {
                'mean': float(y_pred.mean()),
                'min': float(y_pred.min()),
                'max': float(y_pred.max()),
                'std': float(y_pred.std()),
                'count': int(len(y_pred)),
            },
            'actuals': {
                'mean': float(y_test.mean()),
                'min': float(y_test.min()),
                'max': float(y_test.max()),
                'std': float(y_test.std()),
            },
            'metrics': {
                'r2': float(r2),
                'mae': float(mae),
                'rmse': float(rmse),
            },
            'model_info': {
                'trained_at': str(model_data['trained_at'])
            }}
        logger.info(f"prédictions pour {periodicity_name}: r2={r2:.4f}")
        return result
    
    def get_predictions_by_country(self, periodicity_name):
        # on récupère les prédictions par pays pour une périodicité donnée
        if periodicity_name not in self.PERIODICITIES:
            raise ValueError(f"périodicité invalide: {periodicity_name}")
        
        # charger data
        df = self._load_data_from_db()
        df_clean = self._prepare_data(df)

        # on récupère le modèle préentraîné
        model_data = self._load_model(periodicity_name)
        rf = model_data['model']  #Random Forest
        scaler = model_data['scaler'] 

        # X_train = model_data['X_train']
        # y_train = model_data['y_train']

        #réentraîner avec toutes les données
        last_date = df_clean['observation_date'].max()
        #la période de test est 30 jours avant la dernière date
        test_end_date = last_date - timedelta(days=30)
        # on sélectionne seulement les données après la période de test pour les prédictions
        mask_future = df_clean['observation_date'] > test_end_date
        df_future = df_clean[mask_future].copy()
    
        # stock prédictions par pays
        predictions_by_country = {}
        
        # on vas boucler sur chaque pays
        for country in df_future['country'].unique():
            if pd.isna(country):
                continue
            # filtrer les données pour ce pays spécifique
            df_country = df_future[df_future['country'] == country]
            # extraire les features nécessaires et supprimer les lignes avec des valeurs manquantes
            X_country = df_country[self.BEST_FEATURES].dropna()
            # ptit vérid
            if len(X_country) == 0:
                continue
            # normaliser les données
            X_country_scaled = scaler.transform(X_country)
            # on prédit le y du pays
            y_country_pred = rf.predict(X_country_scaled)
            
            # calculer les statistiques des prédictions pour ce pays
            predictions_by_country[country] = {
                'mean': float(y_country_pred.mean()),  # moyenne des prédictions
                'min': float(y_country_pred.min()),   # valeur minimale prédite
                'max': float(y_country_pred.max()),   # valeur maximale prédite
                'std': float(y_country_pred.std()),   # écart-type des prédictions
                'count': int(len(y_country_pred)),    # nombre de prédictions
            }
        
        logger.info(f"prédictions par pays pour {periodicity_name}: {len(predictions_by_country)} pays")
        return predictions_by_country
