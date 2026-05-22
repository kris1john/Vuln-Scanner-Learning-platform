from app.database import async_session
from app.engine.plugins.headers_plugin import HeadersPlugin
from app.engine.plugins.sqli_plugin import SqliPlugin
from app.engine.plugins.xss_plugin import XssPlugin
from app.engine.scanner import Scanner
from app.websocket.manager import manager

SUPPORTED_SCAN_TYPES = {"full", "xss", "sqli", "headers"}


def get_plugins_for_scan_type(scan_type: str):
    """Return the list of plugins for a given scan type."""
    plugin_map = {
        "xss": [XssPlugin],
        "sqli": [SqliPlugin],
        "headers": [HeadersPlugin],
        "full": [XssPlugin, SqliPlugin, HeadersPlugin],
    }
    if scan_type not in SUPPORTED_SCAN_TYPES:
        raise ValueError(f"Unsupported scan type: {scan_type}")
    plugin_classes = plugin_map[scan_type]
    return [cls() for cls in plugin_classes]


def create_scanner(scan_type: str) -> Scanner:
    plugins = get_plugins_for_scan_type(scan_type)
    return Scanner(plugins, manager, async_session)
