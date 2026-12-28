from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from fastapi import Request
from jose import JWTError, jwt
import bcrypt
from slowapi import Limiter

from app.config import settings


def get_real_client_ip(request: Request) -> str:
    """
    Resolves client IP address safely behind Nginx reverse proxy and Cloudflare Tunnel.
    Prefers CF-Connecting-IP, then the first hop in X-Forwarded-For, then remote host.
    """
    cf_ip = request.headers.get("CF-Connecting-IP")
    if cf_ip:
        return cf_ip.strip()
    x_forwarded = request.headers.get("X-Forwarded-For")
    if x_forwarded:
        return x_forwarded.split(",")[0].strip()
    x_real_ip = request.headers.get("X-Real-IP")
    if x_real_ip:
        return x_real_ip.strip()
    return request.client.host if request.client else "127.0.0.1"


limiter = Limiter(key_func=get_real_client_ip)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8")[:72],
            hashed_password.encode("utf-8")
        )
    except Exception:
        return False


def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")


ALLOWED_JWT_ALGORITHMS = {"HS256", "HS384", "HS512"}


def _get_validated_algorithm() -> str:
    alg = (settings.ALGORITHM or "").upper()
    if alg not in ALLOWED_JWT_ALGORITHMS:
        raise ValueError(f"Unsupported JWT algorithm configured: {settings.ALGORITHM}")
    return alg


def create_access_token(data: dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "iat": now})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=_get_validated_algorithm())


def verify_token(token: str) -> dict[str, Any]:
    try:
        alg = _get_validated_algorithm()
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[alg],
            options={"verify_exp": True, "verify_iat": False},
        )
        return payload
    except JWTError as exc:
        raise ValueError("Invalid or expired token") from exc
