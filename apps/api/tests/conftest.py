import pytest

from app import auth as auth_module

@pytest.fixture(autouse=True)
def _reset_rate_limiters():
    auth_module._signup_hits.clear()
    yield
    auth_module._signup_hits.clear()

@pytest.fixture
def anyio_backend():
    return "asyncio"