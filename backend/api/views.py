from django.http import JsonResponse

def annonces(request):
    # Example static data
    data = [
        {"id": 1, "titre": "Appartement lumineux", "ville": "Paris", "prix": 1200},
        {"id": 2, "titre": "Studio moderne", "ville": "Lyon", "prix": 800},
        {"id": 3, "titre": "Maison avec jardin", "ville": "Marseille", "prix": 1500},
    ]
    return JsonResponse(data, safe=False)