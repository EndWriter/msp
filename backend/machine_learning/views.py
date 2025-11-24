from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
import logging
from .services.prediction_service import MortalityRatePredictionService

logger = logging.getLogger(__name__)

import os
import joblib
import pandas as pd
from django.conf import settings

from machine_learning_classification.data_predicting import prediction_classification_pipeline
from machine_learning_classification.__main__ import training_pipeline

@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """
    Endpoint de vérification
    """
    return Response({
        'message': 'Service opérationnel'
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def get_mortality_predictions(request, periodicity):
    # récupère les prédictions du taux de mortalité pour une périodicité donnée (on verra si besoin de plus de périodicités)
    # 7_days, 3_months
    try:
        service = MortalityRatePredictionService()
        predictions = service.predict_mortality_rate(periodicity)
        
        return Response({
            'success': True,
            'data': predictions
        }, status=status.HTTP_200_OK)
    
    except ValueError as e:
        # périodicité invalide
        return Response({
            'success': False,
            'error': str(e),
            'valid_periodicities': ['7_days', '3_months']
        }, status=status.HTTP_400_BAD_REQUEST)
    
    except FileNotFoundError as e:
        # modèle non entraîné
        logger.error(f"modèle non entraîné: {str(e)}")
        return Response({
            'success': False,
            'error': 'modèles non entraînés',
            'soluce': 'POST /api/mortality-predictions/retrain/'
        }, status=status.HTTP_404_NOT_FOUND)
    

@api_view(['GET'])
@permission_classes([AllowAny])
def get_mortality_predictions_by_country(request, periodicity):
    #prédictions du taux de mortalité par pays pour une périodicité donnée
    try:
        service = MortalityRatePredictionService()
        predictions = service.get_predictions_by_country(periodicity)
        
        return Response({
            'success': True,
            'periodicity': periodicity,
            'countries_count': len(predictions),
            'data': predictions
        }, status=status.HTTP_200_OK)
    
    except ValueError as e:
        return Response({
            'success': False,
            'error': str(e),
            'valid_periodicities': ['7_days', '3_months']
        }, status=status.HTTP_400_BAD_REQUEST)
    
    except Exception as e:
        logger.error(f"Erreur {str(e)}")
        return Response({
            'success': False,
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
@permission_classes([AllowAny])
def retrain_models(request):
    # ré-entraine notre modèle de prédiction du taux de mortalité
    try:
        logger.info("réentraînement en cours .............")
        service = MortalityRatePredictionService()
        results = service.train_models()
        
        # formater les résultats
        formatted_results = {}
        for periodicity, metrics in results.items():
            formatted_results[periodicity] = {
                'r2': float(metrics['r2']),
                'mae': float(metrics['mae']),
                'rmse': float(metrics['rmse']),
                'n_train': int(metrics['n_train']),
                'n_test': int(metrics['n_test']),
            }
        
        logger.info("réentraînement terminé")
        return Response({
            'success': True,
            'message': 'modèles réentraînés avec succès',
            'results': formatted_results
        }, status=status.HTTP_200_OK)
    
    except Exception as e:
        logger.error(f" Erreur: {str(e)}")
        return Response({
            'success': False,
            'error': f'erreur lors du réentraînement: {str(e)}'
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
@api_view(['GET'])
@permission_classes([AllowAny])
def machine_learning_predict_clusters(request, period=7):
    """
    Fait la prédiction de classification sur le dernier fichier reçu dans la BDD
    """
    try:
        if period not in [7,90]:
            return Response({
                'error': 'Période invalide : doit être 7 ou 90 jours'
            })
        data = prediction_classification_pipeline(period=period)
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response({
        'prediction': data.to_dict(orient='records')
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def machine_learning_training_clusters(request, period=7):
    """
    Entraîne le modèle pour prédire les prochains clusters dans la BDD
    """
    try:
        if period not in [7,90]:
            return Response({
                'error': 'Période invalide : doit être 7 ou 90 jours'
            })
        training_pipeline(period=period)
    except Exception as e:
        return Response({
            'error': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    return Response({
        'entrainement': 'ok'
    })
