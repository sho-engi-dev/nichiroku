import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.main import app
from app.services.google import GoogleLoginNotConfigured, verify_google_code


def test_Googleの設定がなければ検証せずに止める() -> None:
    with pytest.raises(GoogleLoginNotConfigured):
        verify_google_code("any-code")


def test_Googleの設定がなければAPIは503を返す(db: Session) -> None:
    app.dependency_overrides[get_db] = lambda: db
    try:
        with TestClient(app) as client:
            response = client.post("/api/auth/google", json={"code": "any-code"})
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json() == {"detail": "google_login_not_configured"}
