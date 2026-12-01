package dev.kea.academy

import org.junit.Assert.assertEquals
import org.junit.Test

class NavigationPolicyTest {
    @Test
    fun allowsInternalBundledWebAssets() {
        assertEquals(
            NavigationAction.ALLOW_IN_APP,
            NavigationPolicy.evaluateUrl("https://appassets.androidplatform.net/tracks/t0-linux-networking")
        )
    }

    @Test
    fun opensOfficialDocsExternally() {
        assertEquals(
            NavigationAction.OPEN_EXTERNAL_BROWSER,
            NavigationPolicy.evaluateUrl("https://kubernetes.io/docs/concepts/workloads/pods/")
        )
    }

    @Test
    fun blocksInsecureOrUnknownSchemes() {
        assertEquals(NavigationAction.BLOCK, NavigationPolicy.evaluateUrl("http://example.com"))
        assertEquals(NavigationAction.BLOCK, NavigationPolicy.evaluateUrl("file:///etc/passwd"))
        assertEquals(NavigationAction.BLOCK, NavigationPolicy.evaluateUrl("javascript:alert(1)"))
    }
}
