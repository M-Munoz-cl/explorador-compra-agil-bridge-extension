(() => {
    let ultimoToken = null;
    let aperturaCompraEnCurso = false;


    function extraerBearer(headers) {
        if (!headers) {
            return null;
        }

        try {
            const headersNormalizados = new Headers(headers);
            const authorization =
                headersNormalizados.get("Authorization");

            if (
                authorization &&
                authorization.toLowerCase().startsWith("bearer ")
            ) {
                return authorization.substring(7).trim();
            }
        } catch {
            return null;
        }

        return null;
    }


    function informarToken(token) {
        if (!token || token === ultimoToken) {
            return;
        }

        ultimoToken = token;

        window.postMessage(
            {
                type: "VS_TOKEN_BEARER",
                token: token
            },
            "*"
        );
    }


    function obtenerInputBusqueda() {
        const label = [...document.querySelectorAll("label")]
            .find(
                elemento =>
                    elemento.textContent.trim() ===
                    "ID o Palabra clave"
            );

        return label?.parentElement?.querySelector("input")
            || null;
    }


    function escribirValorReact(input, valor) {
        const descriptor = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value"
        );

        if (!descriptor?.set) {
            return false;
        }

        descriptor.set.call(input, valor);

        input.dispatchEvent(
            new Event("input", {
                bubbles: true
            })
        );

        input.dispatchEvent(
            new Event("change", {
                bubbles: true
            })
        );

        return true;
    }


    function ejecutarOnClickReact(elementoCodigo) {
    let contenedor = elementoCodigo;

    for (
        let nivelContenedor = 0;
        nivelContenedor < 10 && contenedor;
        nivelContenedor++
    ) {
        const enlaces = [
            ...contenedor.querySelectorAll("a")
        ];

        for (const enlace of enlaces) {
            const claveReact = Object.keys(enlace).find(
                clave =>
                    clave.startsWith("__reactProps$")
            );

            if (!claveReact) {
                continue;
            }

            const props = enlace[claveReact];

            if (typeof props?.onClick !== "function") {
                continue;
            }

            console.log(
                "[V&S MAIN] onClick React encontrado:",
                enlace,
                props
            );

            props.onClick({
                preventDefault() {},
                stopPropagation() {},
                currentTarget: enlace,
                target: enlace
            });

            return true;
        }

        contenedor = contenedor.parentElement;
    }

    console.log(
        "[V&S MAIN] No se encontró un enlace con onClick React"
    );

    return false;
}


    function informarResultadoApertura(
        ok,
        codigo,
        error = null
    ) {
        window.postMessage(
            {
                type: "VS_RESULTADO_APERTURA_COMPRA",
                ok: ok,
                codigo: codigo,
                error: error
            },
            "*"
        );
    }


    function buscarYAbrirCompra(codigo) {
        if (aperturaCompraEnCurso || !codigo) {
            return;
        }

        aperturaCompraEnCurso = true;

        const inicio = Date.now();
        const tiempoMaximo = 30000;

        console.log(
            "[V&S MAIN] Esperando buscador:",
            codigo
        );

        const esperarInput = setInterval(() => {
            const input = obtenerInputBusqueda();

            if (!input) {
                if (Date.now() - inicio >= tiempoMaximo) {
                    clearInterval(esperarInput);
                    aperturaCompraEnCurso = false;

                    informarResultadoApertura(
                        false,
                        codigo,
                        "No se encontró el buscador"
                    );
                }

                return;
            }

            clearInterval(esperarInput);

            const valorEscrito =
                escribirValorReact(input, codigo);

            if (!valorEscrito) {
                aperturaCompraEnCurso = false;

                informarResultadoApertura(
                    false,
                    codigo,
                    "No se pudo escribir en el buscador"
                );

                return;
            }

            const formulario = input.closest("form");

            if (!formulario) {
                aperturaCompraEnCurso = false;

                informarResultadoApertura(
                    false,
                    codigo,
                    "No se encontró el formulario"
                );

                return;
            }

            formulario.requestSubmit();

            console.log(
                "[V&S MAIN] Búsqueda enviada:",
                codigo
            );

            const inicioTarjeta = Date.now();

            const esperarTarjeta = setInterval(() => {
                const tarjeta = document.querySelector(
                    `[data-testid="CA-${CSS.escape(codigo)}"]`
                );

                if (!tarjeta) {
                    if (
                        Date.now() - inicioTarjeta >=
                        tiempoMaximo
                    ) {
                        clearInterval(esperarTarjeta);
                        aperturaCompraEnCurso = false;

                        informarResultadoApertura(
                            false,
                            codigo,
                            "No apareció la tarjeta"
                        );
                    }

                    return;
                }

                const abierto =
                    ejecutarOnClickReact(tarjeta);

                if (!abierto) {
                    return;
                }

                clearInterval(esperarTarjeta);
                aperturaCompraEnCurso = false;

                console.log(
                    "[V&S MAIN] Compra abierta:",
                    codigo
                );

                informarResultadoApertura(
                    true,
                    codigo
                );
            }, 200);
        }, 200);
    }


    const fetchOriginal = window.fetch;

    window.fetch = function (input, init = {}) {
        let token = extraerBearer(init.headers);

        if (!token && input instanceof Request) {
            token = extraerBearer(input.headers);
        }

        informarToken(token);

        return fetchOriginal.apply(this, arguments);
    };


    const xhrOpenOriginal =
        XMLHttpRequest.prototype.open;

    const xhrSetHeaderOriginal =
        XMLHttpRequest.prototype.setRequestHeader;


    XMLHttpRequest.prototype.open = function () {
        this.__vsHeaders = {};

        return xhrOpenOriginal.apply(
            this,
            arguments
        );
    };


    XMLHttpRequest.prototype.setRequestHeader =
        function (nombre, valor) {
            this.__vsHeaders[nombre] = valor;

            if (
                nombre.toLowerCase() ===
                "authorization"
            ) {
                const texto = String(valor);

                if (
                    texto
                        .toLowerCase()
                        .startsWith("bearer ")
                ) {
                    informarToken(
                        texto.substring(7).trim()
                    );
                }
            }

            return xhrSetHeaderOriginal.apply(
                this,
                arguments
            );
        };


    window.addEventListener("message", (event) => {
        if (
            event.data?.type ===
            "VS_ABRIR_COMPRA_EN_SPA"
        ) {
            const codigo = String(
                event.data.codigo || ""
            ).trim();

            buscarYAbrirCompra(codigo);
            return;
        }

        if (
            event.data?.type ===
            "VS_SOLICITAR_TOKEN"
        ) {
            if (ultimoToken) {
                window.postMessage(
                    {
                        type: "VS_TOKEN_BEARER",
                        token: ultimoToken
                    },
                    "*"
                );
            }
        }
    });
})();