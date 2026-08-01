let codigoCompraPendiente = null;
let consultaPendienteRealizada = false;


function consultarCompraConToken(token) {
    if (
        consultaPendienteRealizada ||
        !codigoCompraPendiente ||
        !token
    ) {
        return;
    }

    consultaPendienteRealizada = true;

    console.log(
        "[V&S Compra Ágil] Consultando compra autenticada:",
        codigoCompraPendiente
    );

    chrome.runtime.sendMessage(
        {
            type: "CONSULTAR_COMPRA_AGIL",
            codigo: codigoCompraPendiente,
            token: token
        },
        (respuesta) => {
    if (chrome.runtime.lastError) {
        consultaPendienteRealizada = false;

        console.error(
            "[V&S Compra Ágil] Error runtime:",
            chrome.runtime.lastError.message
        );
        return;
    }

    if (!respuesta?.ok) {
        consultaPendienteRealizada = false;
    }

    console.log(
        "[V&S Compra Ágil] Respuesta autenticada:",
        respuesta
    );
}
    );
}

window.addEventListener("message", (event) => {
    if (event.source !== window) {
        return;
    }

    if (event.data?.type === "VS_TOKEN_BEARER") {
        consultarCompraConToken(event.data.token);
        return;
    }

    if (
        event.data?.type ===
        "VS_RESULTADO_APERTURA_COMPRA"
    ) {
        if (event.data.ok) {
            console.log(
                "[V&S Compra Ágil] Compra abierta:",
                event.data.codigo
            );

            chrome.storage.local.remove(
                "compraPendiente"
            );

            return;
        }

        console.error(
            "[V&S Compra Ágil] No se pudo abrir:",
            event.data.error
        );
    }
});

chrome.storage.local.get("compraPendiente", (resultado) => {
    const compraPendiente = resultado.compraPendiente;

    if (!compraPendiente?.codigo) {
        console.log("[V&S Compra Ágil] No hay compra pendiente");
        return;
    }

    codigoCompraPendiente = String(
        compraPendiente.codigo
    ).trim();

    console.log(
    "[V&S Compra Ágil] Código recibido desde Streamlit:",
    codigoCompraPendiente
);

window.postMessage(
    {
        type: "VS_ABRIR_COMPRA_EN_SPA",
        codigo: codigoCompraPendiente
    },
    "*"
);

window.postMessage(
    {
        type: "VS_SOLICITAR_TOKEN"
    },
    "*"
);
});



if (window.location.hostname === "compra-agil.mercadopublico.cl") {

    let codigoCompraAnterior = null;

    function obtenerCodigoCompra() {
        const titulos = [...document.querySelectorAll("h2")];

        const tituloCompra = titulos.find(
            titulo => titulo.textContent.includes("Detalle de la cotización")
        );

        if (!tituloCompra) {
            return null;
        }

        const coincidencia = tituloCompra.textContent.match(
            /\d+-\d+-COT\d+/
        );

        return coincidencia ? coincidencia[0] : null;
    }

    function leerCompra() {
        const codigoCompra = obtenerCodigoCompra();

        if (!codigoCompra) {
            return;
        }

        const labels = [...document.querySelectorAll("label")];

        const camposValorUnitario = labels.filter(
            label => label.textContent.trim() === "Valor unitario"
        );

        if (camposValorUnitario.length === 0) {
            return;
        }

        if (codigoCompra === codigoCompraAnterior) {
            return;
        }

        codigoCompraAnterior = codigoCompra;

        chrome.runtime.sendMessage({
            type: "NUEVA_COMPRA",
            codigo: codigoCompra
        });
    }

    const observer = new MutationObserver(() => {
        leerCompra();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    leerCompra();
}