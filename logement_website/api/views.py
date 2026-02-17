# views.py

from django.shortcuts import redirect, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.decorators import login_required
from django.contrib.auth import get_user_model
from django.core.cache import cache

from rest_framework import generics, viewsets, permissions, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from allauth.socialaccount.models import SocialToken, SocialAccount
from rest_framework_simplejwt.tokens import RefreshToken

import json
import math
import requests

from .models import Annonce, Favorite
from .serializers import UserSerializer, AnnonceSerializer, FavoriteSerializer

User = get_user_model()

# =========================
# Annonces
# =========================
"""class AnnonceViewSet(viewsets.ModelViewSet):
    queryset = Annonce.objects.all()
    serializer_class = AnnonceSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = Annonce.objects.all()

        ville = self.request.query_params.get("ville")
        prix_min = self.request.query_params.get("prix_min")
        prix_max = self.request.query_params.get("prix_max")
        surface_min = self.request.query_params.get("surface_min")
        surface_max = self.request.query_params.get("surface_max")
        pieces = self.request.query_params.get("pieces")

        if ville:
            queryset = queryset.filter(ville__icontains=ville)
        if prix_min:
            queryset = queryset.filter(prix__gte=int(prix_min))
        if prix_max:
            queryset = queryset.filter(prix__lte=int(prix_max))
        if surface_min:
            queryset = queryset.filter(surface__gte=int(surface_min))
        if surface_max:
            queryset = queryset.filter(surface__lte=int(surface_max))
        if pieces:
            queryset = queryset.filter(pieces=int(pieces))

        return queryset
"""

class AnnonceViewSet(viewsets.ModelViewSet):
    queryset = Annonce.objects.all()
    serializer_class = AnnonceSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Annonce.objects.all()

    def list(self, request, *args, **kwargs):
        queryset = Annonce.objects.all()
        params = request.query_params
        warnings = []

        # --- Ville (icontains, toujours appliqué) ---
        ville = params.get("ville")
        if ville:
            queryset = queryset.filter(ville__icontains=ville)

        # --- Prix ---
        prix_min_int = None
        prix_max_int = None

        prix_min = params.get("prix_min")
        if prix_min:
            try:
                prix_min_int = int(prix_min)
                queryset = queryset.filter(prix__gte=prix_min_int)
            except ValueError:
                warnings.append("Le filtre 'prix minimum' est invalide et n'a pas été appliqué.")

        prix_max = params.get("prix_max")
        if prix_max:
            try:
                prix_max_int = int(prix_max)
                queryset = queryset.filter(prix__lte=prix_max_int)
            except ValueError:
                warnings.append("Le filtre 'prix maximum' est invalide et n'a pas été appliqué.")

        if prix_min_int is not None and prix_max_int is not None:
            if prix_min_int > prix_max_int:
                #queryset = Annonce.objects.none()
                warnings.append("Le prix minimum est supérieur au prix maximum : aucun résultat.")

        # --- Surface ---
        surface_min = params.get("surface_min")
        if surface_min:
            try:
                queryset = queryset.filter(surface__gte=int(surface_min))
            except ValueError:
                warnings.append("Le filtre 'surface minimum' est invalide et n'a pas été appliqué.")

        surface_max = params.get("surface_max")
        if surface_max:
            try:
                queryset = queryset.filter(surface__lte=int(surface_max))
            except ValueError:
                warnings.append("Le filtre 'surface maximum' est invalide et n'a pas été appliqué.")

        # --- Pièces ---
        pieces = params.get("pieces")
        if pieces:
            try:
                queryset = queryset.filter(pieces=int(pieces))
            except ValueError:
                warnings.append("Le filtre 'pièces' est invalide et n'a pas été appliqué.")

        serializer = self.get_serializer(queryset, many=True)
        return Response({
            "results": serializer.data,
            "warnings": warnings,
        })

# =========================
# Users
# =========================
class UserCreate(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]


class UserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


# =========================
# Favorites
# =========================
class FavoritesListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        favs = Favorite.objects.filter(user=request.user).select_related("annonce")
        serializer = FavoriteSerializer(favs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class FavoriteToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, annonce_id):
        annonce = get_object_or_404(Annonce, id=annonce_id)
        fav, created = Favorite.objects.get_or_create(user=request.user, annonce=annonce)
        if created:
            return Response({"detail": "added"}, status=status.HTTP_201_CREATED)
        return Response({"detail": "already_exists"}, status=status.HTTP_200_OK)

    def delete(self, request, annonce_id):
        fav = Favorite.objects.filter(user=request.user, annonce_id=annonce_id).first()
        if not fav:
            return Response({"detail": "not_found"}, status=status.HTTP_404_NOT_FOUND)
        fav.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# =========================
# Google callback (JWT)
# =========================
@login_required
def google_login_callback(request):
    user = request.user

    social_account = SocialAccount.objects.filter(user=user).first()
    if not social_account:
        return redirect("http://localhost:5173/login/callback/?error=NoSocialAccount")

    token = SocialToken.objects.filter(account=social_account, account__provider="google").first()
    if token:
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        return redirect(f"http://localhost:5173/login/callback/?access_token={access_token}")

    return redirect("http://localhost:5173/login/callback/?error=NoGoogleToken")


@csrf_exempt
def validate_google_token(request):
    if request.method != "POST":
        return JsonResponse({"detail": "Method not allowed."}, status=405)

    try:
        data = json.loads(request.body)
        google_access_token = data.get("access_token")
        if not google_access_token:
            return JsonResponse({"detail": "Access Token is missing."}, status=400)

        return JsonResponse({"valid": True})
    except json.JSONDecodeError:
        return JsonResponse({"detail": "Invalid JSON."}, status=400)


# =========================
# POI - Around (markets + health + transport)
# =========================

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# ✅ IMPORTANT: transport non strict, sinon métro/RER sont souvent vides (wheelchair pas renseigné sur OSM)
STRICT_PMR_TRANSPORT = False

# ✅ Cache: 10 minutes (tu peux augmenter si tu veux)
POI_CACHE_TTL_SECONDS = 60 * 10


def haversine_m(lat1, lon1, lat2, lon2):
    R = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (math.sin(dphi / 2) ** 2) + math.cos(phi1) * math.cos(phi2) * (math.sin(dlambda / 2) ** 2)
    return 2 * R * math.asin(math.sqrt(a))


def pick_lat_lon(el):
    if "lat" in el and "lon" in el:
        return el["lat"], el["lon"]
    c = el.get("center")
    if c and "lat" in c and "lon" in c:
        return c["lat"], c["lon"]
    return None, None


def is_accessible(wheelchair_value):
    return wheelchair_value in ["yes", "limited"]


def call_overpass(query: str):
    last_err = None
    for url in OVERPASS_ENDPOINTS:
        try:
            r = requests.post(
                url,
                data={"data": query},
                headers={
                    "User-Agent": "SynergieCAP/1.0 (Overpass POI fetch)",
                    "Accept": "application/json",
                },
                timeout=45,
            )
            r.raise_for_status()
            return r.json(), None
        except Exception as e:
            last_err = str(e)
            continue
    return None, last_err


def normalize_poi(el, origin_lat, origin_lng, category, mode=None):
    tags = el.get("tags", {}) or {}
    lat, lng = pick_lat_lon(el)
    if lat is None or lng is None:
        return None

    dist = haversine_m(origin_lat, origin_lng, float(lat), float(lng))
    wheelchair = tags.get("wheelchair")

    address = " ".join(filter(None, [
        tags.get("addr:housenumber"),
        tags.get("addr:street"),
        tags.get("addr:postcode"),
        tags.get("addr:city"),
    ])).strip() or None

    name = tags.get("name") or "Sans nom"

    if category == "markets":
        poi_type = tags.get("shop") or tags.get("amenity") or "market"
    elif category == "health":
        poi_type = tags.get("amenity") or "health"
    else:
        poi_type = tags.get("public_transport") or tags.get("railway") or tags.get("highway") or "transport"

    out = {
        "osm_id": el.get("id"),
        "lat": float(lat),
        "lng": float(lng),
        "name": name,
        "type": poi_type,
        "wheelchair": wheelchair,
        "address": address,
        "distance_m": int(dist),
        "category": category,

        # infos ligne si dispo
        "ref": tags.get("ref"),
        "route_ref": tags.get("route_ref"),
        "line": tags.get("line") or tags.get("ref") or tags.get("route_ref") or tags.get("local_ref"),
        "network": tags.get("network"),
        "operator": tags.get("operator"),
    }

    if mode:
        out["mode"] = mode

    return out


def pick_top(items, k=3, strict=True):
    items = sorted(items, key=lambda x: x["distance_m"])
    if strict:
        acc = [x for x in items if is_accessible(x.get("wheelchair"))]
        return acc[:k]
    acc = [x for x in items if is_accessible(x.get("wheelchair"))]
    if len(acc) >= k:
        return acc[:k]
    unk = [x for x in items if x.get("wheelchair") is None]
    return (acc + unk)[:k]


def best_one(items, strict=True):
    items = sorted(items, key=lambda x: x["distance_m"])
    if strict:
        for x in items:
            if is_accessible(x.get("wheelchair")):
                return x
        return None

    # non strict: accessible sinon unknown sinon None
    for x in items:
        if is_accessible(x.get("wheelchair")):
            return x
    for x in items:
        if x.get("wheelchair") is None:
            return x
    return None


def is_bad_transport(tags):
    if tags.get("amenity") in ["grave_yard", "cemetery", "parking", "place_of_worship"]:
        return True
    if tags.get("landuse") in ["cemetery"]:
        return True
    return False


def detect_mode(tags):
    """
    Priorité:
    1) METRO
    2) RER/TRAIN
    3) BUS
    Comme ça une gare avec des tags bus autour ne sera pas classée BUS par erreur.
    """

    # ===== METRO (d'abord) =====
    if tags.get("railway") == "subway_entrance":
        return "metro"
    if tags.get("station") == "subway" or tags.get("subway") == "yes":
        return "metro"
    if tags.get("railway") == "station" and tags.get("station") == "subway":
        return "metro"

    # ===== RER / TRAIN (ensuite) =====
    if tags.get("railway") in ["station", "halt"]:
        return "rer"
    if tags.get("public_transport") == "station":
        return "rer"

    # Gares parfois taggées platform
    name = (tags.get("name") or "").lower()
    if tags.get("public_transport") == "platform" and any(k in name for k in ["rer", "gare", "station"]):
        return "rer"

    # ===== BUS (en dernier) =====
    if tags.get("highway") == "bus_stop":
        return "bus"
    if tags.get("public_transport") in ["platform", "stop_position"] and tags.get("bus") in ["yes", "designated"]:
        return "bus"

    return None


class AroundPOIView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        lat = request.query_params.get("lat")
        lng = request.query_params.get("lng")
        radius = int(request.query_params.get("radius", 1200))

        if not lat or not lng:
            return Response({"detail": "lat/lng required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            lat_f = float(lat)
            lng_f = float(lng)
        except ValueError:
            return Response({"detail": "lat/lng invalid"}, status=status.HTTP_400_BAD_REQUEST)

        # =========================
        # ✅ CACHE (avant Overpass)
        # =========================
        cache_key = f"pois_around:{round(lat_f, 5)}:{round(lng_f, 5)}:{radius}"
        cached_payload = cache.get(cache_key)
        if cached_payload:
            return Response(cached_payload, status=status.HTTP_200_OK)

        query = f"""
        [out:json][timeout:25];
        (
          /* markets */
          nwr(around:{radius},{lat_f},{lng_f})["shop"="supermarket"];
          nwr(around:{radius},{lat_f},{lng_f})["shop"="convenience"];
          nwr(around:{radius},{lat_f},{lng_f})["amenity"="marketplace"];

          /* health */
          nwr(around:{radius},{lat_f},{lng_f})["amenity"="pharmacy"];
          nwr(around:{radius},{lat_f},{lng_f})["amenity"="doctors"];
          nwr(around:{radius},{lat_f},{lng_f})["amenity"="clinic"];
          nwr(around:{radius},{lat_f},{lng_f})["amenity"="hospital"];

          /* transport - bus */
          nwr(around:{radius},{lat_f},{lng_f})["highway"="bus_stop"];
          nwr(around:{radius},{lat_f},{lng_f})["public_transport"="platform"]["bus"="yes"];
          nwr(around:{radius},{lat_f},{lng_f})["public_transport"="stop_position"]["bus"="yes"];

          /* transport - metro */
          nwr(around:{radius},{lat_f},{lng_f})["railway"="subway_entrance"];
          nwr(around:{radius},{lat_f},{lng_f})["station"="subway"];
          nwr(around:{radius},{lat_f},{lng_f})["subway"="yes"];

          /* transport - rer/train */
          nwr(around:{radius},{lat_f},{lng_f})["railway"="station"];
          nwr(around:{radius},{lat_f},{lng_f})["public_transport"="station"];
          nwr(around:{radius},{lat_f},{lng_f})["public_transport"="platform"];
        );
        out center tags;
        """

        data, err = call_overpass(query)
        if data is None:
            return Response(
                {"detail": "Overpass unavailable", "error": err},
                status=status.HTTP_502_BAD_GATEWAY
            )

        markets = []
        pharmacies = []
        hospitals = []
        metro = []
        rer = []
        bus = []

        for el in data.get("elements", []):
            tags = el.get("tags", {}) or {}

            # ------- MARKETS -------
            if tags.get("shop") in ["supermarket", "convenience"] or tags.get("amenity") == "marketplace":
                p = normalize_poi(el, lat_f, lng_f, "markets")
                if p:
                    markets.append(p)
                continue

            # ------- HEALTH -------
            if tags.get("amenity") == "pharmacy":
                p = normalize_poi(el, lat_f, lng_f, "health")
                if p:
                    pharmacies.append(p)
                continue

            if tags.get("amenity") in ["hospital", "clinic", "doctors"]:
                p = normalize_poi(el, lat_f, lng_f, "health")
                if p:
                    hospitals.append(p)
                continue

            # ------- TRANSPORT -------
            if is_bad_transport(tags):
                continue

            mode = detect_mode(tags)
            if mode:
                p = normalize_poi(el, lat_f, lng_f, "transport", mode=mode)
                if not p:
                    continue

                if mode == "metro":
                    metro.append(p)
                elif mode == "rer":
                    rer.append(p)
                elif mode == "bus":
                    bus.append(p)
                continue

        # =========================
        # Règles demandées:
        # markets: 2 magasins les + proches
        # santé: 1 pharmacie + 1 hopital/cabinet les + proches
        # transport: 1 metro + 1 rer + 1 bus les + proches (accessible si possible, sinon unknown)
        # map: 3 points (health/markets/transport)
        # =========================

        markets_top2 = pick_top(markets, k=2, strict=False)

        pharmacy_best = best_one(pharmacies, strict=False)
        hospital_best = best_one(hospitals, strict=False)

        metro_best = best_one(metro, strict=STRICT_PMR_TRANSPORT)
        rer_best = best_one(rer, strict=STRICT_PMR_TRANSPORT)
        bus_best = best_one(bus, strict=STRICT_PMR_TRANSPORT)

        health_list = [x for x in [pharmacy_best, hospital_best] if x]

        payload = {
            "radius": radius,
            "markets": markets_top2,
            "health": health_list,

            "transport": {
                "metro": [metro_best] if metro_best else [],
                "rer": [rer_best] if rer_best else [],
                "bus": [bus_best] if bus_best else [],
            },

            "best": {
                "markets": markets_top2[0] if len(markets_top2) > 0 else None,
                "health": pharmacy_best or hospital_best,
                "transport": metro_best or rer_best or bus_best,
            }
        }

        # =========================
        # ✅ CACHE (après calcul)
        # =========================
        cache.set(cache_key, payload, POI_CACHE_TTL_SECONDS)

        return Response(payload, status=status.HTTP_200_OK)
