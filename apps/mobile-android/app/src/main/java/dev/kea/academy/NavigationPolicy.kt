package dev.kea.academy

import java.net.URI

enum class NavigationAction {
    ALLOW_IN_APP,
    OPEN_EXTERNAL_BROWSER,
    BLOCK
}

object NavigationPolicy {
    const val ASSET_HOST = "appassets.androidplatform.net"

    private val allowedExternalHosts = setOf(
        "kubernetes.io",
        "gateway-api.sigs.k8s.io",
        "helm.sh",
        "cncf.io",
        "www.cncf.io",
        "github.com"
    )

    fun evaluateUrl(rawUrl: String): NavigationAction {
        val parsed = runCatching { URI(rawUrl) }.getOrNull() ?: return NavigationAction.BLOCK
        val scheme = parsed.scheme?.lowercase() ?: return NavigationAction.BLOCK
        if (scheme != "https") {
            return NavigationAction.BLOCK
        }
        val host = parsed.host?.lowercase() ?: return NavigationAction.BLOCK
        if (host == ASSET_HOST) {
            return NavigationAction.ALLOW_IN_APP
        }
        if (allowedExternalHosts.contains(host) || host.endsWith(".kubernetes.io")) {
            return NavigationAction.OPEN_EXTERNAL_BROWSER
        }
        return NavigationAction.BLOCK
    }
}
