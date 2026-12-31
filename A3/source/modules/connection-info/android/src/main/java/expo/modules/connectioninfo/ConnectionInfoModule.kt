package expo.modules.connectioninfo

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import okhttp3.Call
import okhttp3.Connection
import okhttp3.ConnectionPool
import okhttp3.EventListener
import okhttp3.Handshake
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Proxy
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit

// Sends one request and reports the real connection it used: both IP addresses and ports,
// the TLS version, the cipher, the server certificate and the time of every step.
class ConnectionInfoModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ConnectionInfo")

    AsyncFunction("send") { method: String, url: String, body: String? ->
      send(method, url, body)
    }
  }

  private fun send(method: String, url: String, body: String?): Map<String, Any?> {
    val watcher = Watcher()
    // A new client without saved connections, so every request opens its own connection.
    val client = OkHttpClient.Builder()
      .eventListener(watcher)
      .connectionPool(ConnectionPool(0, 1, TimeUnit.SECONDS))
      .callTimeout(15, TimeUnit.SECONDS)
      .build()
    val request = Request.Builder()
      .url(url)
      .method(method, body?.toRequestBody("application/json".toMediaType()))
      .build()
    return try {
      client.newCall(request).execute().use { watcher.result(it.code, null) }
    } catch (e: IOException) {
      watcher.result(0, e.message ?: e.javaClass.simpleName)
    } finally {
      client.dispatcher.executorService.shutdown()
    }
  }

  private class Watcher : EventListener() {
    private var start = 0L
    private val steps = LinkedHashMap<String, Int>()
    private val info = HashMap<String, Any?>()

    private fun mark(step: String) {
      steps[step] = ((System.nanoTime() - start) / 1_000_000).toInt()
    }

    override fun callStart(call: Call) { start = System.nanoTime() }
    override fun dnsEnd(call: Call, domainName: String, inetAddressList: List<InetAddress>) = mark("dns")
    override fun secureConnectStart(call: Call) = mark("connect")
    override fun secureConnectEnd(call: Call, handshake: Handshake?) = mark("tls")
    override fun requestBodyEnd(call: Call, byteCount: Long) = mark("sent")
    override fun responseHeadersEnd(call: Call, response: Response) = mark("reply")

    override fun connectFailed(call: Call, inetSocketAddress: InetSocketAddress, proxy: Proxy, protocol: okhttp3.Protocol?, ioe: IOException) {
      steps.remove("connect")
      steps.remove("tls")
    }

    override fun connectionAcquired(call: Call, connection: Connection) {
      val socket = connection.socket()
      info["localIp"] = address(socket.localAddress)
      info["localPort"] = socket.localPort
      info["remoteIp"] = address(socket.inetAddress)
      info["remotePort"] = socket.port
      connection.handshake()?.let { h ->
        info["tls"] = h.tlsVersion.javaName
        info["cipher"] = h.cipherSuite.javaName
        (h.peerCertificates.firstOrNull() as? X509Certificate)?.let { c ->
          info["certName"] = part(c.subjectX500Principal.name, "CN")
          info["certIssuer"] = part(c.issuerX500Principal.name, "O")
        }
      }
    }

    private fun address(a: InetAddress?) = a?.hostAddress?.substringBefore('%')
    private fun part(name: String, key: String) =
      name.split(',').firstOrNull { it.trim().startsWith("$key=") }?.substringAfter('=')

    fun result(status: Int, reason: String?): Map<String, Any?> =
      info + mapOf("status" to status, "reason" to reason, "steps" to steps.map { mapOf("name" to it.key, "ms" to it.value) })
  }
}
