
import os
import uuid
import logging
import requests

from decimal import Decimal, InvalidOperation
from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify, request
from dotenv import load_dotenv


load_dotenv()

subscription_api = Blueprint("subscription_api", __name__)

PAYSTACK_CURRENCY = "NGN"
PAYSTACK_BASE_URL = "https://api.paystack.co"

logger = logging.getLogger(__name__)


# --------------------------------------------------
# SUPABASE HELPERS
# --------------------------------------------------

def supabase_config():
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_KEY")

    if not url or not key:
        raise RuntimeError("Supabase environment variables are missing.")

    return url.rstrip("/"), key


def supabase_headers():
    _, key = supabase_config()

    return {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }


def supabase_request(method, table, params=None, payload=None, prefer=None):
    url, _ = supabase_config()

    headers = supabase_headers()

    if prefer:
        headers["Prefer"] = prefer

    response = requests.request(
        method,
        f"{url}/rest/v1/{table}",
        headers=headers,
        params=params,
        json=payload,
        timeout=20,
    )

    if not response.ok:
        raise RuntimeError(
            f"Supabase request failed ({response.status_code}): "
            f"{response.text[:500]}"
        )

    if response.status_code == 204 or not response.text:
        return []

    return response.json()


def get_public_user(auth_user_id):
    users = supabase_request(
        "GET",
        "users",
        params={
            "auth_user_id": f"eq.{auth_user_id}",
            "select": "id,auth_user_id,email,full_name,role",
            "limit": 1,
        },
    )

    return users[0] if users else None


# --------------------------------------------------
# AUTHENTICATION
# --------------------------------------------------

def authenticate_request():
    authorization = request.headers.get("Authorization", "")

    if not authorization.startswith("Bearer "):
        return None, None, (
            jsonify({"error": "Authentication required."}),
            401,
        )

    token = authorization.split(" ", 1)[1].strip()

    if not token:
        return None, None, (
            jsonify({"error": "Invalid access token."}),
            401,
        )

    try:
        url, key = supabase_config()

        response = requests.get(
            f"{url}/auth/v1/user",
            headers={
                "apikey": key,
                "Authorization": f"Bearer {token}",
            },
            timeout=15,
        )

        if not response.ok:
            return None, None, (
                jsonify({
                    "error": "Your session has expired. Please sign in again."
                }),
                401,
            )

        auth_user = response.json()
        public_user = get_public_user(auth_user.get("id"))

        if not public_user:
            return None, None, (
                jsonify({"error": "Student profile not found."}),
                404,
            )

        return auth_user, public_user, None

    except Exception:
        logger.exception("Subscription authentication failed.")

        return None, None, (
            jsonify({
                "error": "Unable to verify your account right now."
            }),
            500,
        )


def authenticate_admin():
    _, public_user, error = authenticate_request()

    if error:
        return None, error

    if str(public_user.get("role", "")).lower() != "admin":
        return None, (
            jsonify({"error": "Administrator access required."}),
            403,
        )

    return public_user, None


# --------------------------------------------------
# PRICING HELPERS
# --------------------------------------------------

def get_global_settings():
    settings = supabase_request(
        "GET",
        "subscription_settings",
        params={
            "id": "eq.1",
            "select": "*",
            "limit": 1,
        },
    )

    if not settings:
        raise RuntimeError(
            "Subscription settings have not been configured."
        )

    return settings[0]


def get_student_pricing(user_id):
    settings = get_global_settings()

    custom = supabase_request(
        "GET",
        "student_subscription_pricing",
        params={
            "user_id": f"eq.{user_id}",
            "select": "*",
            "limit": 1,
        },
    )

    if custom:
        pricing = custom[0]

        return {
            "price": float(pricing["custom_price"]),
            "currency": settings["currency"],
            "duration_days": int(pricing["duration_days"]),
            "is_custom": True,
        }

    return {
        "price": float(settings["premium_price"]),
        "currency": settings["currency"],
        "duration_days": int(settings["duration_days"]),
        "is_custom": False,
    }


def validate_pricing(price, duration_days):
    try:
        price = Decimal(str(price))
        duration_days = int(duration_days)

        if not price.is_finite() or price < 0:
            raise ValueError("Price cannot be negative.")

        if duration_days < 1 or duration_days > 3650:
            raise ValueError(
                "Duration must be between 1 and 3650 days."
            )

        return price, duration_days

    except (InvalidOperation, TypeError, ValueError):
        raise ValueError(
            "Enter a valid price and subscription duration."
        )


def write_audit_log(user_id, performed_by, action, details):
    supabase_request(
        "POST",
        "subscription_audit_log",
        payload={
            "user_id": user_id,
            "performed_by": performed_by,
            "action": action,
            "details": details,
        },
        prefer="return=minimal",
    )


# --------------------------------------------------
# SUBSCRIPTION HELPERS
# --------------------------------------------------

def get_active_subscription(user_id):
    subscriptions = supabase_request(
        "GET",
        "subscriptions",
        params={
            "user_id": f"eq.{user_id}",
            "status": "eq.active",
            "select": "*",
            "order": "created_at.desc,id.desc",
            "limit": 1,
        },
    )

    if not subscriptions:
        return None

    subscription = subscriptions[0]

    try:
        expiry = datetime.fromisoformat(
            subscription["expires_at"].replace("Z", "+00:00")
        )

        if expiry > datetime.now(timezone.utc):
            return subscription

    except (ValueError, TypeError, AttributeError, KeyError):
        pass

    return None


def activate_premium(
    user_id,
    duration_days,
    action="premium_activated",
):
    now = datetime.now(timezone.utc)

    previous = supabase_request(
        "GET",
        "subscriptions",
        params={
            "user_id": f"eq.{user_id}",
            "select": "*",
            "order": "created_at.desc,id.desc",
            "limit": 1,
        },
    )

    start_from = now

    if previous:
        latest = previous[0]

        if latest.get("status") == "active":
            try:
                expiry = datetime.fromisoformat(
                    latest["expires_at"].replace("Z", "+00:00")
                )

                if expiry > now:
                    start_from = expiry

            except (ValueError, TypeError, AttributeError):
                pass

    expires = start_from + timedelta(days=duration_days)

    created = supabase_request(
        "POST",
        "subscriptions",
        payload={
            "user_id": user_id,
            "plan": "premium",
            "started_at": now.isoformat(),
            "expires_at": expires.isoformat(),
            "status": "active",
        },
        prefer="return=representation",
    )

    if not created:
        raise RuntimeError(
            "Premium subscription could not be created."
        )

    subscription = created[0]

    write_audit_log(
        user_id,
        None,
        action,
        {
            "subscription_id": subscription["id"],
            "duration_days": duration_days,
            "expires_at": expires.isoformat(),
        },
    )

    return subscription


# --------------------------------------------------
# PAYSTACK HELPERS
# --------------------------------------------------

def paystack_headers():
    secret = os.getenv("PAYSTACK_SECRET_KEY")

    if not secret:
        raise RuntimeError(
            "PAYSTACK_SECRET_KEY is not configured."
        )

    return {
        "Authorization": f"Bearer {secret}",
        "Content-Type": "application/json",
    }


def safe_response_json(response):
    try:
        result = response.json()
        return result if isinstance(result, dict) else {}
    except (ValueError, requests.exceptions.JSONDecodeError):
        return {}


def mark_payment_failed(reference):
    if not reference:
        return

    try:
        supabase_request(
            "PATCH",
            "payments",
            params={
                "reference": f"eq.{reference}",
                "status": "eq.pending",
            },
            payload={"status": "failed"},
        )
    except Exception:
        logger.exception(
            "Could not update failed payment record. Reference: %s",
            reference,
        )


# --------------------------------------------------
# STUDENT ENDPOINTS
# --------------------------------------------------

@subscription_api.get("/subscription/pricing")
def subscription_pricing():
    _, student, error = authenticate_request()

    if error:
        return error

    try:
        pricing = get_student_pricing(student["id"])

        return jsonify({
            "success": True,
            "pricing": pricing,
        })

    except Exception:
        logger.exception("Unable to load subscription pricing.")

        return jsonify({
            "success": False,
            "error": "Unable to load subscription pricing.",
        }), 500


@subscription_api.get("/subscription/me")
def my_subscription():
    _, student, error = authenticate_request()

    if error:
        return error

    try:
        subscriptions = supabase_request(
            "GET",
            "subscriptions",
            params={
                "user_id": f"eq.{student['id']}",
                "select": "*",
                "order": "created_at.desc,id.desc",
                "limit": 20,
            },
        )

        pricing = get_student_pricing(student["id"])

        return jsonify({
            "success": True,
            "student": {
                "id": student["id"],
                "email": student.get("email"),
                "full_name": student.get("full_name"),
            },
            "pricing": pricing,
            "latest_subscription": (
                subscriptions[0] if subscriptions else None
            ),
            "subscriptions": subscriptions,
        })

    except Exception:
        logger.exception("Unable to load student subscription.")

        return jsonify({
            "success": False,
            "error": "Unable to load your subscription information.",
        }), 500


# --------------------------------------------------
# ADMIN: GLOBAL PRICING
# --------------------------------------------------

@subscription_api.get("/admin/subscriptions/settings")
def admin_get_subscription_settings():
    _, error = authenticate_admin()

    if error:
        return error

    try:
        return jsonify({
            "success": True,
            "settings": get_global_settings(),
        })

    except Exception:
        logger.exception("Unable to load admin subscription settings.")

        return jsonify({
            "success": False,
            "error": "Unable to load subscription settings.",
        }), 500


@subscription_api.put("/admin/subscriptions/settings")
def admin_update_subscription_settings():
    admin, error = authenticate_admin()

    if error:
        return error

    data = request.get_json(silent=True) or {}

    try:
        price, duration = validate_pricing(
            data.get("premium_price"),
            data.get("duration_days"),
        )

        updated = supabase_request(
            "PATCH",
            "subscription_settings",
            params={"id": "eq.1"},
            payload={
                "premium_price": float(price),
                "duration_days": duration,
                "currency": PAYSTACK_CURRENCY,
                "updated_by": admin["id"],
            },
            prefer="return=representation",
        )

        if not updated:
            return jsonify({
                "success": False,
                "error": "Subscription settings were not updated.",
            }), 500

        return jsonify({
            "success": True,
            "message": "Global subscription pricing updated.",
            "settings": updated[0],
        })

    except ValueError as exc:
        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except Exception:
        logger.exception("Unable to update global subscription pricing.")

        return jsonify({
            "success": False,
            "error": "Unable to update global subscription pricing.",
        }), 500


# --------------------------------------------------
# ADMIN: INDIVIDUAL STUDENT PRICING
# --------------------------------------------------

@subscription_api.put(
    "/admin/subscriptions/students/<int:user_id>/pricing"
)
def admin_set_student_pricing(user_id):
    admin, error = authenticate_admin()

    if error:
        return error

    data = request.get_json(silent=True) or {}

    try:
        price, duration = validate_pricing(
            data.get("custom_price"),
            data.get("duration_days"),
        )

        student = supabase_request(
            "GET",
            "users",
            params={
                "id": f"eq.{user_id}",
                "select": "id",
                "limit": 1,
            },
        )

        if not student:
            return jsonify({
                "success": False,
                "error": "Student not found.",
            }), 404

        updated = supabase_request(
            "POST",
            "student_subscription_pricing",
            payload={
                "user_id": user_id,
                "custom_price": float(price),
                "duration_days": duration,
                "updated_by": admin["id"],
            },
            prefer="resolution=merge-duplicates,return=representation",
        )

        write_audit_log(
            user_id,
            admin["id"],
            "custom_pricing_updated",
            {
                "custom_price": float(price),
                "duration_days": duration,
            },
        )

        return jsonify({
            "success": True,
            "message": "Student pricing updated.",
            "pricing": updated[0] if updated else None,
        })

    except ValueError as exc:
        return jsonify({
            "success": False,
            "error": str(exc),
        }), 400

    except Exception:
        logger.exception("Unable to update individual student pricing.")

        return jsonify({
            "success": False,
            "error": "Unable to update this student's pricing.",
        }), 500


@subscription_api.delete(
    "/admin/subscriptions/students/<int:user_id>/pricing"
)
def admin_remove_student_pricing(user_id):
    admin, error = authenticate_admin()

    if error:
        return error

    try:
        supabase_request(
            "DELETE",
            "student_subscription_pricing",
            params={"user_id": f"eq.{user_id}"},
        )

        write_audit_log(
            user_id,
            admin["id"],
            "custom_pricing_removed",
            {
                "message": (
                    "Student returned to global subscription pricing."
                )
            },
        )

        return jsonify({
            "success": True,
            "message": (
                "Student now uses global subscription pricing."
            ),
        })

    except Exception:
        logger.exception("Unable to remove custom student pricing.")

        return jsonify({
            "success": False,
            "error": "Unable to remove custom student pricing.",
        }), 500


# --------------------------------------------------
# PAYSTACK: INITIALIZE PAYMENT
# --------------------------------------------------

@subscription_api.post("/subscription/payment/initialize")
def initialize_subscription_payment():
    _, student, error = authenticate_request()

    if error:
        return error

    reference = None
    payment_record_created = False
    paystack_request_started = False

    try:
        pricing = get_student_pricing(student["id"])

        price = Decimal(str(pricing["price"]))
        duration = int(pricing["duration_days"])
        currency = str(pricing["currency"]).upper()

        if currency != PAYSTACK_CURRENCY:
            return jsonify({
                "success": False,
                "error": "Unsupported payment currency.",
            }), 400

        if not price.is_finite() or price < 0:
            return jsonify({
                "success": False,
                "error": "Invalid subscription price.",
            }), 400

        # Complimentary Premium does not require Paystack.
        if price == 0:
            existing = get_active_subscription(student["id"])

            if existing:
                return jsonify({
                    "success": True,
                    "complimentary": True,
                    "already_active": True,
                    "message": "Your Premium access is already active.",
                    "subscription": existing,
                })

            subscription = activate_premium(
                student["id"],
                duration,
                "complimentary_subscription_activated",
            )

            return jsonify({
                "success": True,
                "complimentary": True,
                "message": "Your complimentary Premium access is active.",
                "subscription": subscription,
            })

        # NGN prices must resolve to whole kobo.
        amount_kobo_decimal = price * 100
        amount_kobo = int(amount_kobo_decimal)

        if amount_kobo_decimal != amount_kobo:
            return jsonify({
                "success": False,
                "error": (
                    "Subscription price must have at most "
                    "two decimal places."
                ),
            }), 400

        if amount_kobo < 100:
            return jsonify({
                "success": False,
                "error": "Payment amount is below the Paystack minimum.",
            }), 400

        email = str(student.get("email") or "").strip()

        if not email:
            return jsonify({
                "success": False,
                "error": "Your account email address is missing.",
            }), 400

        callback_url = os.getenv("PAYSTACK_CALLBACK_URL", "").strip()

        if not callback_url.startswith("https://"):
            raise RuntimeError(
                "PAYSTACK_CALLBACK_URL must be a valid HTTPS URL."
            )

        # Validate Paystack credentials before creating a payment row.
        headers = paystack_headers()

        # Generate a unique payment reference.
        reference = f"OVERMATHS_{uuid.uuid4().hex}"

        # Save the exact price and duration for this purchase.
        supabase_request(
            "POST",
            "payments",
            payload={
                "user_id": student["id"],
                "amount": str(price),
                "reference": reference,
                "status": "pending",
                "gateway": "paystack",
                "currency": currency,
                "purchase_duration_days": duration,
            },
            prefer="return=minimal",
        )

        payment_record_created = True

        logger.info(
            "Starting Paystack initialization. Reference: %s",
            reference,
        )

        # From this point, a timeout may mean Paystack received the request.
        paystack_request_started = True

        response = requests.post(
            f"{PAYSTACK_BASE_URL}/transaction/initialize",
            headers=headers,
            json={
                "email": email,
                "amount": amount_kobo,
                "currency": currency,
                "reference": reference,
                "callback_url": callback_url,
                "metadata": {
                    "student_id": student["id"],
                    "subscription_duration_days": duration,
                    "product": "Overmaths Premium",
                },
            },
            timeout=25,
        )

        result = safe_response_json(response)

        logger.info(
            "Paystack initialization response. Reference: %s, "
            "HTTP status: %s, Paystack status: %s, Message: %s",
            reference,
            response.status_code,
            result.get("status"),
            str(result.get("message", "No message returned"))[:300],
        )

        # A definite rejection can safely be marked failed.
        definite_rejection = (
            response.status_code < 500
            and (
                not response.ok
                or result.get("status") is False
            )
        )

        if definite_rejection:
            mark_payment_failed(reference)

            return jsonify({
                "success": False,
                "error": "Unable to start payment. Please try again.",
            }), 502

        if not response.ok or not result.get("status"):
            # A server error or ambiguous response may mean Paystack
            # received the request. Keep the local payment pending.
            logger.error(
                "Paystack initialization result is uncertain. "
                "Reference: %s, HTTP status: %s",
                reference,
                response.status_code,
            )

            return jsonify({
                "success": False,
                "error": (
                    "We could not confirm the payment session. "
                    "Please try again shortly or contact support."
                ),
                "reference": reference,
            }), 502

        payment_data = result.get("data") or {}

        authorization_url = payment_data.get("authorization_url")
        access_code = payment_data.get("access_code")

        if not authorization_url or not access_code:
            logger.error(
                "Paystack response did not contain a complete "
                "payment session. Reference: %s",
                reference,
            )

            # Do not mark this failed: Paystack may have initialized it.
            return jsonify({
                "success": False,
                "error": (
                    "We could not confirm the payment session. "
                    "Please contact support if this continues."
                ),
                "reference": reference,
            }), 502

        logger.info(
            "Paystack payment session initialized successfully. "
            "Reference: %s",
            reference,
        )

        return jsonify({
            "success": True,
            "complimentary": False,
            "reference": reference,
            "authorization_url": authorization_url,
            "access_code": access_code,
        })

    except requests.exceptions.Timeout:
        logger.exception(
            "Paystack initialization timed out. Reference: %s",
            reference,
        )

        if payment_record_created and not paystack_request_started:
            mark_payment_failed(reference)

        return jsonify({
            "success": False,
            "error": (
                "Payment initialization timed out. "
                "Please try again shortly."
            ),
            "reference": reference,
        }), 504

    except requests.exceptions.RequestException:
        logger.exception(
            "Paystack network request failed. Reference: %s",
            reference,
        )

        if payment_record_created and not paystack_request_started:
            mark_payment_failed(reference)

        return jsonify({
            "success": False,
            "error": (
                "We couldn't connect to the payment service. "
                "Please try again shortly."
            ),
            "reference": reference,
        }), 502

    except Exception:
        logger.exception(
            "Subscription payment initialization failed. "
            "Reference: %s",
            reference,
        )

        # Only mark failed if the Paystack request was never started.
        # Once it starts, its outcome may be uncertain.
        if payment_record_created and not paystack_request_started:
            mark_payment_failed(reference)

        return jsonify({
            "success": False,
            "error": (
                "We couldn't initialize your payment. Please try again."
            ),
            "reference": reference,
        }), 500


# --------------------------------------------------
# PAYSTACK: VERIFY PAYMENT
# --------------------------------------------------

@subscription_api.post("/subscription/payment/verify")
def verify_subscription_payment():
    _, student, error = authenticate_request()

    if error:
        return error

    data = request.get_json(silent=True) or {}
    reference = str(data.get("reference", "")).strip()

    if not reference:
        return jsonify({
            "success": False,
            "error": "Payment reference is required.",
        }), 400

    try:
        # Retrieve this student's own payment record.
        payments = supabase_request(
            "GET",
            "payments",
            params={
                "reference": f"eq.{reference}",
                "user_id": f"eq.{student['id']}",
                "gateway": "eq.paystack",
                "select": "*",
                "limit": 1,
            },
        )

        if not payments:
            return jsonify({
                "success": False,
                "error": "Payment record not found.",
            }), 404

        payment = payments[0]

        # Idempotent response for an already completed payment.
        if payment["status"] == "successful":
            return jsonify({
                "success": True,
                "already_processed": True,
                "message": "This payment has already been verified.",
                "subscription_id": payment.get("subscription_id"),
            })

        if payment["status"] != "pending":
            return jsonify({
                "success": False,
                "error": "This payment is not awaiting verification.",
            }), 400

        if payment.get("currency") != PAYSTACK_CURRENCY:
            return jsonify({
                "success": False,
                "error": "Payment currency verification failed.",
            }), 400

        response = requests.get(
            f"{PAYSTACK_BASE_URL}/transaction/verify/{reference}",
            headers=paystack_headers(),
            timeout=25,
        )

        result = safe_response_json(response)

        if not response.ok or not result.get("status"):
            logger.error(
                "Paystack verification request failed. "
                "Reference: %s, HTTP status: %s, Message: %s",
                reference,
                response.status_code,
                str(result.get("message", "No message returned"))[:300],
            )

            return jsonify({
                "success": False,
                "error": (
                    "Payment verification is temporarily unavailable."
                ),
            }), 502

        transaction = result.get("data") or {}

        # Paystack must confirm successful payment.
        if transaction.get("status") != "success":
            return jsonify({
                "success": False,
                "error": (
                    "Paystack has not confirmed a successful payment."
                ),
            }), 400

        # Verify the exact amount saved when payment was initialized.
        expected_amount = int(
            Decimal(str(payment["amount"])) * 100
        )

        if transaction.get("amount") != expected_amount:
            return jsonify({
                "success": False,
                "error": "Payment amount verification failed.",
            }), 400

        # Verify currency.
        if transaction.get("currency") != payment["currency"]:
            return jsonify({
                "success": False,
                "error": "Payment currency verification failed.",
            }), 400

        # Verify the reference.
        if transaction.get("reference") != reference:
            return jsonify({
                "success": False,
                "error": "Payment reference verification failed.",
            }), 400

        # Verify that the Paystack customer matches this student.
        customer_email = (
            transaction.get("customer", {}).get("email", "")
        )

        student_email = str(student.get("email") or "")

        if (
            not customer_email
            or customer_email.strip().lower()
            != student_email.strip().lower()
        ):
            return jsonify({
                "success": False,
                "error": "Payment account verification failed.",
            }), 400

        # Complete payment and activate Premium atomically in PostgreSQL.
        completion = supabase_request(
            "POST",
            "rpc/complete_paystack_subscription",
            payload={
                "p_reference": reference,
                "p_gateway_transaction_id": str(
                    transaction.get("id", "")
                ),
                "p_gateway_response": transaction,
            },
        )

        if not isinstance(completion, dict) or not completion.get("success"):
            raise RuntimeError(
                "Payment completion returned an unexpected response."
            )

        return jsonify({
            "success": True,
            "message": (
                "Payment verified. Premium is now active."
            ),
            "already_processed": completion.get(
                "already_processed", False
            ),
            "subscription": completion.get("subscription"),
            "subscription_id": completion.get("subscription_id"),
        })

    except Exception:
        logger.exception(
            "Subscription payment verification failed. "
            "Reference: %s",
            reference,
        )

        return jsonify({
            "success": False,
            "error": (
                "We couldn't verify your payment. Please try again."
            ),
        }), 500
