chrome.runtime.onInstalled.addListener(() => {
    chrome.sidePanel.setPanelBehavior({
        openPanelOnActionClick: true
    });
});


function guardarCompraDesdePestana(tab) {
    if (!tab?.id || !tab.url) {
        return;
    }

    const coincidencia = tab.url.match(
        /^https:\/\/compra-agil\.mercadopublico\.cl\/resumen-cotizacion\/(\d+-\d+-COT\d+)\/?(?:[?#].*)?$/
    );

    if (!coincidencia) {
        return;
    }

    const codigo = coincidencia[1];

    chrome.storage.local.set({
        ultimaCompraDetectada: {
            codigo: codigo,
            tabId: tab.id,
            fecha: new Date().toISOString()
        }
    });

    console.log(
        "[V&S Background] Pestaña Compra Ágil activada:",
        codigo,
        "tabId:",
        tab.id
    );
}


chrome.tabs.onActivated.addListener(
    async ({ tabId }) => {
        try {
            const tab = await chrome.tabs.get(tabId);

            guardarCompraDesdePestana(tab);
        } catch (error) {
            console.warn(
                "[V&S Background] No se pudo leer la pestaña activa:",
                error
            );
        }
    }
);


chrome.tabs.onUpdated.addListener(
    (tabId, changeInfo, tab) => {
        if (
            changeInfo.status !== "complete" &&
            !changeInfo.url
        ) {
            return;
        }

        guardarCompraDesdePestana(tab);
    }
);



chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {


    // Guardar la última Compra Ágil detectada
    if (message?.type === "NUEVA_COMPRA") {
        const codigo = String(
            message.codigo || ""
        ).trim();

        const tabId = sender.tab?.id;

        if (!codigo || tabId == null) {
            sendResponse({
                ok: false,
                error: "Falta código o pestaña"
            });

            return;
        }

        chrome.storage.local.set(
            {
                ultimaCompraDetectada: {
                    codigo: codigo,
                    tabId: tabId,
                    fecha: new Date().toISOString()
                }
            },
            () => {
                if (chrome.runtime.lastError) {
                    sendResponse({
                        ok: false,
                        error: chrome.runtime.lastError.message
                    });

                    return;
                }

                console.log(
                    "[V&S Background] Compra detectada:",
                    codigo,
                    "tabId:",
                    tabId
                );

                sendResponse({
                    ok: true,
                    codigo: codigo,
                    tabId: tabId
                });
            }
        );

        return true;
    }

    // Abrir Compra Ágil desde Streamlit
    if (message?.type === "ABRIR_COMPRA_AGIL") {
        const codigo = String(message.codigo || "").trim();

        if (!codigo) {
            sendResponse({
                ok: false,
                error: "Código vacío"
            });

            return;
        }

        chrome.storage.local.set(
            {
                compraPendiente: {
                    codigo: codigo,
                    fecha: new Date().toISOString()
                }
            },
            () => {
                if (chrome.runtime.lastError) {
                    sendResponse({
                        ok: false,
                        error: chrome.runtime.lastError.message
                    });

                    return;
                }

                const urlCompra =
                    "https://compra-agil.mercadopublico.cl/" +
                    "resumen-cotizacion/" +
                    encodeURIComponent(codigo);

                chrome.tabs.create(
                    {
                        url: urlCompra
                    },
                    () => {
                        if (chrome.runtime.lastError) {
                            sendResponse({
                                ok: false,
                                error: chrome.runtime.lastError.message
                            });

                            return;
                        }

                        sendResponse({
                            ok: true,
                            codigo: codigo
                        });
                    }
                );
            }
        );

        return true;
    }


    // Consultar compra usando el Bearer capturado
    if (message?.type === "CONSULTAR_COMPRA_AGIL") {
        const codigo = String(message.codigo || "").trim();
        const token = String(message.token || "").trim();

        if (!codigo || !token) {
            sendResponse({
                ok: false,
                error: "Falta código o token"
            });

            return;
        }

        const url =
            "https://servicios-compra-agil.mercadopublico.cl/" +
            "v1/compra-agil/solicitud/" +
            encodeURIComponent(codigo) +
            "?size=20&page=0";

        console.log(
            "[V&S Background] Consultando compra autenticada:",
            codigo
        );

        fetch(url, {
            method: "GET",
            headers: {
                "Accept": "application/json",
                "Authorization": `Bearer ${token}`
            }
        })
            .then(async (respuesta) => {
                const texto = await respuesta.text();

                let datos;

                try {
                    datos = JSON.parse(texto);
                } catch {
                    datos = texto;
                }

                console.log(
                    "[V&S Background] Estado autenticado:",
                    respuesta.status
                );

                console.log(
                    "[V&S Background] Datos de la compra:",
                    datos
                );

                sendResponse({
                    ok: respuesta.ok,
                    status: respuesta.status,
                    datos: datos
                });
            })
            .catch((error) => {
                console.error(
                    "[V&S Background] Error:",
                    error
                );

                sendResponse({
                    ok: false,
                    error: error.message
                });
            });

        return true;
    }
});