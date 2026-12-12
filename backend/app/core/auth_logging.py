"""Dedicated, sanitized authentication diagnostics for hosted deployments."""

import logging
import sys
from typing import TextIO

_AUTH_LOGGER_NAME = "app.api.v1.endpoints.account"
_AUTH_LOG_FORMAT = (
    "%(asctime)s %(levelname)s %(name)s event=%(message)s "
    "correlation_id=%(correlation_id)s stage=%(stage)s outcome=%(outcome)s "
    "duration_ms=%(duration_ms)d proxy_present=%(proxy_present)s "
    "custom_ca_present=%(custom_ca_present)s reason=%(reason)s"
)


def configure_auth_logging(stream: TextIO | None = None) -> None:
    """Route only sanitized auth events to stderr (or an injected test stream).

    This deliberately avoids changing the root logger or Uvicorn's own logging
    configuration. Repeated calls replace the dedicated logger's handlers,
    preventing duplicate output during application reloads and tests.
    """
    logger = logging.getLogger(_AUTH_LOGGER_NAME)
    handler = logging.StreamHandler(stream if stream is not None else sys.stderr)
    handler.setLevel(logging.INFO)
    handler.setFormatter(logging.Formatter(_AUTH_LOG_FORMAT))

    for existing in tuple(logger.handlers):
        logger.removeHandler(existing)
        existing.close()

    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False
