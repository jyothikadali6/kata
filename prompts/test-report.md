# Test Report — Event Ticket Booking System

**Date:** December 11, 2026  
**Platform:** win32, Python 3.11.9  
**Framework:** pytest 9.2.0 + pytest-asyncio 1.5.0 + pytest-cov 7.1.0  

---

## Summary

| Metric | Value |
|---|---|
| Total tests | 38 |
| Passed | **38** |
| Failed | 0 |
| Errors | 0 |
| Duration | ~49 seconds |
| Total coverage | **79%** |

---

## Test Results

### Unit Tests — `tests/unit/`

| Test | Result |
|---|---|
| `TestPasswordHashing::test_hash_is_not_plaintext` | ✅ PASS |
| `TestPasswordHashing::test_correct_password_verifies` | ✅ PASS |
| `TestPasswordHashing::test_wrong_password_fails` | ✅ PASS |
| `TestPasswordHashing::test_different_hashes_for_same_password` | ✅ PASS |
| `TestJWT::test_created_token_decodes_to_correct_subject` | ✅ PASS |
| `TestJWT::test_tampered_token_returns_none` | ✅ PASS |
| `TestJWT::test_garbage_token_returns_none` | ✅ PASS |
| `TestJWT::test_empty_string_returns_none` | ✅ PASS |
| `TestEventIsPast::test_future_event_is_not_past` | ✅ PASS |
| `TestEventIsPast::test_past_event_is_past` | ✅ PASS |
| `TestEventIsSoldOut::test_event_with_seats_is_not_sold_out` | ✅ PASS |
| `TestEventIsSoldOut::test_event_with_zero_seats_is_sold_out` | ✅ PASS |

### Integration Tests — `tests/integration/`

#### Auth (`test_auth.py`)

| Test | Result |
|---|---|
| `TestRegister::test_register_returns_201_and_user_data` | ✅ PASS |
| `TestRegister::test_register_duplicate_email_returns_409` | ✅ PASS |
| `TestRegister::test_register_duplicate_username_returns_409` | ✅ PASS |
| `TestRegister::test_register_weak_password_returns_422` | ✅ PASS |
| `TestRegister::test_register_invalid_email_returns_422` | ✅ PASS |
| `TestLogin::test_login_returns_token` | ✅ PASS |
| `TestLogin::test_login_wrong_password_returns_401` | ✅ PASS |
| `TestLogin::test_login_nonexistent_user_returns_401` | ✅ PASS |

#### Events (`test_events.py`)

| Test | Result |
|---|---|
| `TestEventCreation::test_unauthenticated_user_cannot_create_event` | ✅ PASS |
| `TestEventCreation::test_regular_user_cannot_create_event` | ✅ PASS |
| `TestEventCreation::test_duplicate_event_code_returns_409` | ✅ PASS |
| `TestEventCreation::test_admin_can_create_event` | ✅ PASS |
| `TestEventSearch::test_search_by_category` | ✅ PASS |
| `TestEventSearch::test_search_by_name` | ✅ PASS |
| `TestEventSearch::test_search_by_price_range` | ✅ PASS |

#### Bookings (`test_bookings.py`)

| Test | Result |
|---|---|
| `TestBookTickets::test_user_can_book_tickets` | ✅ PASS |
| `TestBookTickets::test_booking_decreases_seats` | ✅ PASS |
| `TestBookTickets::test_cannot_book_more_tickets_than_available` | ✅ PASS |
| `TestBookTickets::test_cannot_book_zero_tickets` | ✅ PASS |
| `TestBookTickets::test_cannot_book_past_event` | ✅ PASS |
| `TestBookTickets::test_total_price_is_price_times_tickets` | ✅ PASS |
| `TestCancelBooking::test_user_can_cancel_own_booking` | ✅ PASS |
| `TestCancelBooking::test_cancellation_returns_seats` | ✅ PASS |
| `TestCancelBooking::test_another_user_cannot_cancel_booking` | ✅ PASS |
| `TestCancelBooking::test_cannot_cancel_booking_twice` | ✅ PASS |
| `TestCancelBooking::test_my_bookings_returns_user_bookings` | ✅ PASS |

---

## Coverage Report

```
Name                                     Stmts   Miss  Cover
------------------------------------------------------------
app\core\config.py                          12      0   100%
app\core\security.py                        22      0   100%
app\models\booking.py                       23      0   100%
app\models\event.py                         27      0   100%
app\models\user.py                          18      0   100%
app\schemas\booking.py                      23      0   100%
app\schemas\user.py                         30      1    97%
app\api\routes\auth.py                      15      0   100%
app\api\routes\bookings.py                  18      0   100%
app\api\routes\events.py                    39      3    92%
app\schemas\event.py                        84     13    85%
app\api\dependencies.py                     22      4    82%
app\repositories\user_repository.py         21      5    76%
app\repositories\booking_repository.py      23      6    74%
app\repositories\event_repository.py        48     13    73%
app\db\session.py                            6      2    67%
app\services\auth_service.py                24     12    50%
app\services\booking_service.py             50     30    40%
app\services\event_service.py               62     37    40%
------------------------------------------------------------
TOTAL                                      592    127    79%
```

---

## Business Rules Verified by Tests

| Business Rule | Test(s) |
|---|---|
| Unique event code — rejected with 409 | `test_duplicate_event_code_returns_409` |
| Ticket count ≥ 1 — rejected with 422 | `test_cannot_book_zero_tickets` |
| Ticket count ≤ seats available — rejected with 400 | `test_cannot_book_more_tickets_than_available` |
| Seats decrease on booking | `test_booking_decreases_seats` |
| Cannot book a past event | `test_cannot_book_past_event` |
| Total price = ticket price × tickets | `test_total_price_is_price_times_tickets` |
| Only owner can cancel | `test_another_user_cannot_cancel_booking` |
| Cannot cancel twice | `test_cannot_cancel_booking_twice` |
| Seats restored on cancellation | `test_cancellation_returns_seats` |
| Admin-only event creation/mutation | `test_regular_user_cannot_create_event`, `test_unauthenticated_user_cannot_create_event` |
