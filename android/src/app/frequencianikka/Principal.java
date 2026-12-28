package app.frequencianikka;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Casca do app: mostra o endereço publicado, então toda novidade chega sem instalar outro APK.
 * Sem internet, quem responde é o service worker da página, guardado na primeira abertura.
 */
public class Principal extends Activity {
    private static final String CASA = "https://lucaspagnota.github.io/frequencia_nikka/";
    private static final int PEDIDO_ABRIR = 1;
    private static final int PEDIDO_SALVAR = 2;

    private WebView tela;
    private ValueCallback<Uri[]> aoEscolher;
    private String aSalvar;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        tela = new WebView(this);
        tela.setBackgroundColor(Color.parseColor("#2b0f1e"));
        tela.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(tela);

        WebSettings ajustes = tela.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setAllowFileAccess(false);
        ajustes.setAllowContentAccess(false);

        tela.addJavascriptInterface(new Ponte(), "NikkaAndroid");
        tela.setWebViewClient(new Navegacao());
        tela.setWebChromeClient(new Janelas());

        if (estado == null || tela.restoreState(estado) == null) tela.loadUrl(CASA);
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        tela.saveState(estado);
    }

    @Override
    protected void onResume() {
        super.onResume();
        tela.onResume();
    }

    @Override
    protected void onPause() {
        tela.onPause();
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        if (tela.canGoBack()) tela.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        Uri uri = resultado == RESULT_OK && dados != null ? dados.getData() : null;
        if (pedido == PEDIDO_ABRIR && aoEscolher != null) {
            aoEscolher.onReceiveValue(uri == null ? null : new Uri[] { uri });
            aoEscolher = null;
        } else if (pedido == PEDIDO_SALVAR) {
            if (uri != null && aSalvar != null) gravar(uri, aSalvar);
            aSalvar = null;
        }
    }

    private void gravar(Uri uri, String conteudo) {
        try (OutputStream saida = getContentResolver().openOutputStream(uri)) {
            saida.write(conteudo.getBytes(StandardCharsets.UTF_8));
            avisar("Arquivo salvo.");
        } catch (IOException | RuntimeException e) {
            avisar("Não deu para salvar o arquivo.");
        }
    }

    private void avisar(String texto) {
        Toast.makeText(this, texto, Toast.LENGTH_LONG).show();
    }

    private void abrirFora(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException e) {
            avisar("Nenhum aplicativo abre este link.");
        }
    }

    private class Navegacao extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest pedido) {
            if (pedido.getUrl().toString().startsWith(CASA)) return false;
            abrirFora(pedido.getUrl());
            return true;
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest pedido, WebResourceError erro) {
            if (!pedido.isForMainFrame()) return;
            v.loadDataWithBaseURL(null,
                "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'>"
                + "<body style='margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;"
                + "background:#2b0f1e;color:#f8eddd;font:18px sans-serif;text-align:center;padding:24px;box-sizing:border-box'>"
                + "<p>Na primeira vez, o app precisa de internet.</p>"
                + "<a href='" + CASA + "' style='background:#f28d78;color:#2b0f1e;padding:14px 26px;border-radius:14px;"
                + "font-weight:bold;text-decoration:none'>Tentar de novo</a>",
                "text/html", "utf-8", null);
        }
    }

    private class Janelas extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retorno, FileChooserParams opcoes) {
            if (aoEscolher != null) aoEscolher.onReceiveValue(null);
            aoEscolher = retorno;
            Intent abrir = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            abrir.addCategory(Intent.CATEGORY_OPENABLE);
            abrir.setType("*/*");
            try {
                startActivityForResult(abrir, PEDIDO_ABRIR);
            } catch (ActivityNotFoundException e) {
                aoEscolher = null;
                return false;
            }
            return true;
        }
    }

    /** Métodos que a página chama em window.NikkaAndroid (ver src/lib/aparelho.ts). */
    private class Ponte {
        @JavascriptInterface
        public void salvar(final String nome, final String tipo, final String conteudo) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    aSalvar = conteudo;
                    Intent criar = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    criar.addCategory(Intent.CATEGORY_OPENABLE);
                    criar.setType(tipo);
                    criar.putExtra(Intent.EXTRA_TITLE, nome);
                    try {
                        startActivityForResult(criar, PEDIDO_SALVAR);
                    } catch (ActivityNotFoundException e) {
                        aSalvar = null;
                        avisar("Não deu para salvar o arquivo.");
                    }
                }
            });
        }

        @JavascriptInterface
        public void cor(final String hex, final boolean clara) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    int cor;
                    try {
                        cor = Color.parseColor(hex);
                    } catch (IllegalArgumentException e) {
                        return;
                    }
                    tela.setBackgroundColor(cor);
                    getWindow().setStatusBarColor(cor);
                    int visao = clara ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0;
                    // ícones escuros na barra de navegação só existem a partir do Android 8
                    if (Build.VERSION.SDK_INT >= 26) {
                        getWindow().setNavigationBarColor(cor);
                        if (clara) visao |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                    getWindow().getDecorView().setSystemUiVisibility(visao);
                }
            });
        }
    }
}
