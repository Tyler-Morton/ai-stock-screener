from types import SimpleNamespace

import claude_parser


class FakeClient:
    def __init__(self, content=None, error=None):
        self.calls = []
        self.messages = self
        self._content, self._error = content or [], error

    def create(self, **kwargs):
        self.calls.append(kwargs)
        if self._error:
            raise self._error
        return SimpleNamespace(content=self._content)


def use(monkeypatch, client):
    monkeypatch.setattr(claude_parser, "_client", client)
    return client


def test_forces_the_screen_tool(monkeypatch):
    client = use(monkeypatch, FakeClient([SimpleNamespace(type="tool_use", input={"explanation": "x"})]))
    claude_parser.parse_query("oversold tech")
    call = client.calls[0]
    assert call["tool_choice"] == {"type": "tool", "name": "set_screen_filters"}
    assert call["model"] == claude_parser.MODEL


def test_tool_input_is_validated(monkeypatch):
    tool = SimpleNamespace(type="tool_use", input={"rsi": {"max": 35}, "sector": "tech", "bogus": 1,
                                                   "explanation": "Oversold tech"})
    use(monkeypatch, FakeClient([tool]))
    out = claude_parser.parse_query("oversold tech")
    assert out["rsi"] == {"min": None, "max": 35.0}
    assert out["sector"] == "tech"
    assert "bogus" not in out


def test_api_error_falls_back_to_empty_screen(monkeypatch):
    use(monkeypatch, FakeClient(error=RuntimeError("overloaded")))
    out = claude_parser.parse_query("high dividend utilities")
    assert out["sector"] is None
    assert out["explanation"] == "Screen for: high dividend utilities"


def test_text_only_reply_falls_back(monkeypatch):
    use(monkeypatch, FakeClient([SimpleNamespace(type="text", text="I think you want...")]))
    assert claude_parser.parse_query("anything")["explanation"] == "Screen for: anything"
