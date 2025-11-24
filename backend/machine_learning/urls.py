from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health_check, name='ml_health'),
    #prédiction taux de mortalité
    path('mortality-predictions/retrain/', views.retrain_models, name='retrain_models'),
    path('mortality-predictions/<str:periodicity>/by-country/', views.get_mortality_predictions_by_country, name='mortality_predictions_by_country'),
    path('mortality-predictions/<str:periodicity>/', views.get_mortality_predictions, name='mortality_predictions'),
    #prédiction cluster
    path('predict_clusters/<int:period>', views.machine_learning_predict_clusters, name='ml_classification'),
    path('training_clusters/<int:period>', views.machine_learning_training_clusters, name='ml_training_clusters')
]