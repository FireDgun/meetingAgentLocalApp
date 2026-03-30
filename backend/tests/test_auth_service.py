"""Tests for the authentication service (JWT, password hashing)."""
import uuid

import pytest

from app.services.auth_service import (
    create_access_token,
    create_password_reset_token,
    create_refresh_token,
    decode_access_token,
    decode_password_reset_token,
    decode_refresh_token,
    hash_password,
    verify_password,
)


class TestPasswordHashing:
    def test_hash_password_returns_hash(self):
        hashed = hash_password("MySecurePassword123!")
        assert hashed != "MySecurePassword123!"
        assert hashed.startswith("$2b$")

    def test_verify_password_correct(self):
        password = "MySecurePassword123!"
        hashed = hash_password(password)
        assert verify_password(password, hashed) is True

    def test_verify_password_incorrect(self):
        hashed = hash_password("CorrectPassword123!")
        assert verify_password("WrongPassword", hashed) is False

    def test_different_passwords_produce_different_hashes(self):
        hash1 = hash_password("Password1!")
        hash2 = hash_password("Password2!")
        assert hash1 != hash2

    def test_same_password_produces_different_hashes(self):
        """bcrypt uses random salt so same password -> different hash."""
        hash1 = hash_password("SamePassword!")
        hash2 = hash_password("SamePassword!")
        assert hash1 != hash2
        # But both should verify correctly
        assert verify_password("SamePassword!", hash1) is True
        assert verify_password("SamePassword!", hash2) is True


class TestAccessTokens:
    def test_create_and_decode_access_token(self):
        user_id = uuid.uuid4()
        token = create_access_token(user_id)
        decoded_id = decode_access_token(token)
        assert decoded_id == user_id

    def test_decode_invalid_token_returns_none(self):
        result = decode_access_token("invalid.token.here")
        assert result is None

    def test_decode_empty_string_returns_none(self):
        result = decode_access_token("")
        assert result is None

    def test_access_token_not_decoded_as_refresh(self):
        """Access token should NOT decode as refresh token."""
        user_id = uuid.uuid4()
        token = create_access_token(user_id)
        result = decode_refresh_token(token)
        assert result is None


class TestRefreshTokens:
    def test_create_and_decode_refresh_token(self):
        user_id = uuid.uuid4()
        token = create_refresh_token(user_id)
        decoded_id = decode_refresh_token(token)
        assert decoded_id == user_id

    def test_refresh_token_not_decoded_as_access(self):
        """Refresh token should NOT decode as access token."""
        user_id = uuid.uuid4()
        token = create_refresh_token(user_id)
        result = decode_access_token(token)
        assert result is None

    def test_decode_invalid_refresh_token_returns_none(self):
        result = decode_refresh_token("not.a.real.token")
        assert result is None


class TestPasswordResetTokens:
    def test_create_and_decode_reset_token(self):
        email = "user@example.com"
        token = create_password_reset_token(email)
        decoded_email = decode_password_reset_token(token)
        assert decoded_email == email

    def test_decode_invalid_reset_token_returns_none(self):
        result = decode_password_reset_token("invalid")
        assert result is None

    def test_access_token_not_valid_as_reset_token(self):
        """Access token should NOT be usable as password reset token."""
        user_id = uuid.uuid4()
        token = create_access_token(user_id)
        result = decode_password_reset_token(token)
        assert result is None
