from sqlalchemy import create_engine
import pandas as pd

def load():
    try :
        username = "postgres"
        password = "password"
        host = "db"
        port = "5432"
        database = "msp_db"

        # Création de l'engine SQLAlchemy
        engine = create_engine(f"postgresql+psycopg2://{username}:{password}@{host}:{port}/{database}")

        query = """
        SELECT
            od.*,
            c.country_name AS country,
            c."hospital_beds_per_1K",
            c."physicians_per_1K",
            c.health_expense_per_inhabitant,
            c.population_density_per_km2,
            c.median_age,
            l.province_state,
            l.population
        FROM observation_data AS od
        LEFT JOIN locations AS l
            ON od.location_id = l.id
        LEFT JOIN country_infrastructures AS c
            ON l.country_id = c.id
        AND l.province_state IS NULL
        AND l.city IS NULL;
        """

        df = pd.read_sql(query, engine)
        df = df[df['province_state'].isna() | (df['province_state'] == '') | (df['province_state'] == 'None')]

        # Réinitialiser l’index pour qu’il soit consécutif
        df = df.reset_index(drop=True)
        df.drop(columns=['location_id','province_state','pandemic_id','created_at','updated_at','file_id','id'], inplace=True)
        # print(df.info())
        return df
    except Exception as e: print(e)