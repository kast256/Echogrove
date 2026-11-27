import ipaddress

def safe_ip(value: str | None) -> str | None:
    """Return value only if it is a valid IP literal; otherwise None.
    Protects the INET column from non-IP strings (test clients, proxies, spoofed headers)."""
    if not value:
        return None
    try:
        ipaddress.ip_address(value)
        return value
    except ValueError:
        return None