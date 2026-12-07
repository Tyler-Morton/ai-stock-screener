from filters import ENUM_FIELDS, RANGE_FIELDS, json_schema, validate


def test_unknown_keys_are_dropped():
    out = validate({"rsi": {"min": 30, "max": None}, "favorite_color": "blue"})
    assert "favorite_color" not in out
    assert out["rsi"] == {"min": 30.0, "max": None}


def test_made_up_enum_values_become_null():
    out = validate({"sector": "crypto", "macd": "BULLISH_CROSS"})
    assert out["sector"] is None
    assert out["macd"] == "bullish_cross"  # case is normalized, value is real


def test_min_greater_than_max_is_swapped():
    assert validate({"price": {"min": 50, "max": 10}})["price"] == {"min": 10.0, "max": 50.0}


def test_impossible_values_are_ignored():
    out = validate({"rsi": {"min": -5, "max": 140}, "dividend_yield": {"min": 6}})
    assert out["rsi"] is None
    assert out["dividend_yield"] == {"min": 6.0, "max": None}


def test_strings_and_bools_are_not_numbers():
    out = validate({"beta": {"min": "low", "max": True}, "adx": {"min": "25"}})
    assert out["beta"] is None
    assert out["adx"] == {"min": 25.0, "max": None}


def test_garbage_input_gives_empty_screen_with_fallback_explanation():
    out = validate("not a dict", query="cheap tech stocks")
    assert all(out[f] is None for f in RANGE_FIELDS)
    assert all(out[f] is None for f in ENUM_FIELDS)
    assert out["explanation"] == "Screen for: cheap tech stocks"


def test_schema_lists_every_field():
    props = json_schema()["properties"]
    assert set(props) == set(RANGE_FIELDS) | set(ENUM_FIELDS) | {"explanation"}
    assert None in props["sector"]["enum"]
