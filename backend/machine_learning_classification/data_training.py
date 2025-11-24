import pandas as pd
import joblib
import matplotlib.pyplot as plt

from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix

def training(df,period) :
    print("Identification de la variable cible et des variables potentiellement explicatives")
    y = df['cluster_prediction']
    X = df.drop(columns=['cluster_prediction','country','new_cases_category'])

    print("Commencement du training")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=0.2,
        shuffle=True,
        random_state=42,
    )

    # Recherche des meilleurs hyperparamètres avec GridSearchCV

    # rf_grid = RandomForestClassifier()
    # gr_space = {
    #     'max_depth': [3,5,7,10],
    #     'n_estimators': [100, 200, 300],
    #     'max_features': [10, 20, 30, 40, 50],
    #     'min_samples_leaf': [1, 2, 4]
    # }

    # grid = GridSearchCV(rf_grid, gr_space, cv = 2, scoring='recall_macro', verbose = 3, n_jobs=7)
    # model_grid = grid.fit(X_train, y_train)

    # print('Best hyperparameters are '+str(model_grid.best_params_))
    # print('Best score is: ' + str(model_grid.best_score_))

    # clf = model_grid.best_estimator_

    clf= RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        max_features=40,
        min_samples_leaf=1,
        random_state=42,
        n_jobs=-1
    )
    clf.fit(X_train, y_train)

    y_pred=clf.predict(X_test)
    
    print(classification_report(y_test, y_pred))
    print(f"Accuracy Score:", accuracy_score(y_test, y_pred))
    print(f"Confusion Matrix:\n", confusion_matrix(y_test, y_pred))

    importances = clf.feature_importances_
    feature_names = X.columns

    # On met tout dans un DataFrame pour bien visualiser
    feat_imp = pd.DataFrame({
        'Feature': feature_names,
        'Importance': importances
    }).sort_values(by='Importance', ascending=False)

    print("\n=== Feature Importances ===")
    print(feat_imp)

    plt.figure(figsize=(10, 6))
    plt.barh(feat_imp['Feature'][:10], feat_imp['Importance'][:10])
    plt.xlabel('Importance')
    plt.title('Top 10 des variables les plus importantes')
    plt.gca().invert_yaxis()
    plt.tight_layout()
    plt.show()

    # Sauvegarde du modèle RandomForest entraîné
    joblib.dump(clf, f'./machine_learning_classification/random_forest_cluster{period}.pkl')
