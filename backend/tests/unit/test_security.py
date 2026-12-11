"""
Unit tests for security utilities.
These tests have no I/O — they test pure functions only.
"""
import pytest
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password


class TestPasswordHashing:
    def test_hash_is_not_plaintext(self):
        hashed = hash_password("secret123")
        assert hashed != "secret123"

    def test_correct_password_verifies(self):
        hashed = hash_password("correct-horse")
        assert verify_password("correct-horse", hashed) is True

    def test_wrong_password_fails(self):
        hashed = hash_password("correct-horse")
        assert verify_password("wrong-horse", hashed) is False

    def test_different_hashes_for_same_password(self):
        # bcrypt uses a salt so two hashes of the same string must differ
        h1 = hash_password("same-pass")
        h2 = hash_password("same-pass")
        assert h1 != h2


class TestJWT:
    def test_created_token_decodes_to_correct_subject(self):
        token = create_access_token(subject="user-123")
        assert decode_access_token(token) == "user-123"

    def test_tampered_token_returns_none(self):
        token = create_access_token(subject="user-123")
        tampered = token[:-4] + "xxxx"
        assert decode_access_token(tampered) is None

    def test_garbage_token_returns_none(self):
        assert decode_access_token("not.a.real.token") is None

    def test_empty_string_returns_none(self):
        assert decode_access_token("") is None
