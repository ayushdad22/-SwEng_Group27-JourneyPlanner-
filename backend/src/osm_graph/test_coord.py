from .coord import Coord


def test_haversine_distance_simple():
    """
    Test haversine distance for two simple inputs
    """
    a = Coord.model_validate({"lat": 25, "lon": 25})
    b = Coord.model_validate({"lat": 15, "lon": 15})

    expected = 1524.5
    dist = a.haversine_distance(b)

    assert round(dist, 1) == expected


def test_haversine_distance_precise():
    """
    Test haversine distance for two more precise inputs
    """
    a = Coord.model_validate({"lat": 53.34163439432974, "lon": -6.254865389522934})
    b = Coord.model_validate({"lat": 53.34292709584971, "lon": -6.257651839002303})

    expected = 0.2
    dist = a.haversine_distance(b)

    assert round(dist, 1) == expected
