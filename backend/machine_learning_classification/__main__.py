import sys
import os
import django

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "msp_backend.settings")
django.setup()

from machine_learning_classification.data_load import load
from machine_learning_classification.data_preprocessing import clean_nan_data, date_split, get_season
from machine_learning_classification.data_discretization import get_discretization
from machine_learning_classification.data_experiment import experiment
from machine_learning_classification.data_dummy import get_dummies
from machine_learning_classification.data_training import training


def training_pipeline(period):
    
    df=load()
    df=clean_nan_data(df)
    df=date_split(df)
    df=get_season(df)
    df=get_discretization(df,period)
    df=experiment(df,period=period)
    df=get_dummies(df,period)
    training(df,period)

# Pour lancer avec make machine learning sans que Django le relance constamment
if __name__ == "__main__":
    training_pipeline(period=7)
    training_pipeline(period=90)

# predict()