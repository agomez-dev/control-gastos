// ** CONFIGURACIÓN DE SUPABASE **
const SUPABASE_URL = 'https://bnptvlupfrexmiinbbbj.supabase.co'; // La URL base
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJucHR2bHVwZnJleG1paW5iYmJqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjYwMjQ3MywiZXhwIjoyMDc4MTc4NDczfQ.HX5Z-VdWamwRD_Tz3Eq-tJ9Gd7csKnhii410yJkpIP4'; 
const TABLE_LOGIN = 'login_user';
const TABLE_GASTOS = 'gastos';

// Inicialización del cliente Supabase (usamos la URL base)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Elementos del DOM
const loginContainer = document.getElementById('login-container');
const gestorModalContainer = document.getElementById('gestor-modal-container');
const gestorModalContent = document.getElementById('gestor-modal-content');
const gestorContent = document.getElementById('gestor-content');
const loginErrorEl = document.getElementById('login-error');

// Referencias al modal interno de CRUD
const modalContainer = document.getElementById('crud-modal-container');
const modalContent = document.getElementById('crud-modal-content');

// Lógica de Hashing (Usando js-sha256)
function hashPassword(password) {
    return sha256.hex(password);
}

// ** LÓGICA DE AUTENTICACIÓN **

/**
 * Simula el login consultando el hash de la contraseña.
 */
async function login(username, password) {
    loginErrorEl.classList.add('hidden');
    const hashedPassword = hashPassword(password);
    
    try {
        // 1. Consultar el usuario en la tabla 'login_user'
        const { data, error } = await supabaseClient
            .from(TABLE_LOGIN)
            .select('name, password')
            .eq('name', username)
            .limit(1);

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error("Usuario no encontrado.");
        }

        const user = data[0];

        // 2. Verificar la contraseña (comparando el hash ingresado con el hash almacenado)
        if (hashedPassword !== user.password) {
            throw new Error("Contraseña incorrecta.");
        }

        // ✅ Login exitoso
        localStorage.setItem("isUserLoggedIn", "true");
        localStorage.setItem("currentUser", user.name);
        console.log("✅ Login correcto:", user.name);
        return true;

    } catch (err) {
        console.error("Error ejecutando login:", err.message);
        loginErrorEl.textContent = "Error: " + (err.message || "Credenciales incorrectas.");
        loginErrorEl.classList.remove('hidden');
        return false;
    }
}

/**
 * Inicializa la interfaz al iniciar la aplicación.
 */
function initializeApp() {
    const isLoggedIn = localStorage.getItem("isUserLoggedIn") === "true";
    
    if (isLoggedIn) {
        loginContainer.classList.add('hidden');
        showGestorModal();
    } else {
        loginContainer.classList.remove('hidden');
    }

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        const success = await login(username, password);
        if (success) {
            loginContainer.classList.add('hidden');
            showGestorModal();
        }
    });
}

/**
 * Muestra el modal con el Gestor de Gastos.
 */
function showGestorModal() {
    // Inyectar el contenido del Gestor de Gastos (código completo)
    gestorContent.innerHTML = getGestorContent(); 
    
    // Inicializar las variables y funciones del gestor que están en el ámbito global
    initializeGestorFunctions();

    gestorModalContainer.classList.remove('hidden');
    gestorModalContainer.classList.add('flex');

    setTimeout(() => {
        gestorModalContent.classList.remove('scale-95', 'opacity-0');
        gestorModalContent.classList.add('scale-100', 'opacity-100');
    }, 10);
}

/**
 * Cierra la sesión y regresa a la pantalla de login.
 */
function logout() {
    if (!confirm("¿Estás seguro de que quieres cerrar la sesión?")) return;
    localStorage.removeItem("isUserLoggedIn");
    localStorage.removeItem("currentUser");
    
    // Ocultar modal y mostrar login
    gestorModalContent.classList.remove('scale-100', 'opacity-100');
    gestorModalContent.classList.add('scale-95', 'opacity-0');
    
    setTimeout(() => { 
        gestorModalContainer.classList.remove('flex');
        gestorModalContainer.classList.add('hidden'); 
        location.reload(); // Recargar para limpiar el estado
    }, 300);
}

// ----------------------------------------------------------------------
// ** INICIO: Código del Gestor de Gastos (Función para inyección) **
// ----------------------------------------------------------------------

function getGestorContent() {
    // Este es el HTML principal del gestor de gastos (sin <head> ni <body>)
    return `
        <header class="text-center mb-6">
            <h1 class="text-3xl font-bold text-gray-800">Control de Egresos Compartidos</h1>
        </header>

        <div class="mx-auto mb-8 bg-white p-4 rounded-xl shadow-md">
            <h2 class="text-xl font-semibold mb-3 text-gray-700 border-b pb-2">Resumen de Egresos</h2>
            <div class="flex flex-wrap justify-between text-center">
                
                <div class="w-full sm:w-1/3 p-2">
                    <p class="text-sm font-medium text-gray-500">Total de Egresos Acumulados (Gastos + Pagadas)</p>
                    <p id="total-egresos" class="text-2xl font-extrabold text-red-600 mt-1">$0.00</p>
                </div>
                
                <div class="w-full sm:w-1/3 p-2 border-t sm:border-t-0 sm:border-l border-gray-200">
                    <p class="text-sm font-medium text-gray-500">Total Cuentas **Pagadas**</p>
                    <p id="total-pagado" class="text-2xl font-extrabold text-green-600 mt-1">$0.00</p>
                </div>
                
                <div class="w-full sm:w-1/3 p-2 border-t sm:border-t-0 sm:border-l border-gray-200">
                    <p class="text-sm font-medium text-gray-500">Total Cuentas **Pendientes**</p>
                    <p id="total-adeudado" class="text-2xl font-extrabold text-blue-600 mt-1">$0.00</p>
                </div>
                
            </div>
        </div>

        <div class="flex justify-center space-x-4 mb-6">
            <button id="btn-cuenta-pagar" class="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg transition duration-150 shadow-lg">
                🗓️ Nueva Cuenta por Pagar
            </button>
            <button id="btn-gasto" class="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg transition duration-150 shadow-lg">
                ➖ Nuevo Gasto
            </button>
        </div>
        
        <div class="mx-auto mb-6">
            <input 
                type="text" 
                id="search-input" 
                placeholder="Buscar por categoría o descripción..." 
                class="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500"
                onkeyup="window.filtrarYRedibujar()"
            >
        </div>

        <div class="mx-auto bg-white p-6 rounded-xl shadow-xl">
            <div class="flex border-b mb-4">
                <button id="tab-cuentas" class="tab-button py-2 px-4 text-sm font-medium border-b-2 transition duration-150 text-blue-600 border-blue-500">
                    Cuentas por Pagar
                </button>
                <button id="tab-gastos" class="tab-button py-2 px-4 text-sm font-medium border-b-2 transition duration-150 text-gray-500 border-transparent">
                    Historial Gastos
                </button>
            </div>

            <div id="timeline-container">
                <div id="cuentas-timeline" class="timeline-content"></div>
                <div id="gastos-timeline" class="timeline-content hidden"></div>
            </div>
        </div>
    `;
}

// ----------------------------------------------------------------------
// ** FIN: Código del Gestor de Gastos (Función para inyección) **
// ----------------------------------------------------------------------

// ----------------------------------------------------------------------
// ** INICIO: Funciones del Gestor de Gastos (Inicialización) **
// ----------------------------------------------------------------------

function initializeGestorFunctions() {
    // 1. JSON de Categorías
    const DATA = {
        categoriasGasto: ["Comida/Supermercado", "Vivienda/Alquiler", "Transporte/Gasolina", "Educación/Escuela", "Entretenimiento/Ocio", "Gym/Salud", "Deudas/Préstamos", "Otros Gastos"],
        categoriasCuentas: ["Renta", "Servicios (Luz/Agua/Gas)", "Internet/Teléfono", "Tarjeta de Crédito", "Préstamo Personal", "Seguros", "Suscripciones"]
    };
    const CATEGORIAS_GASTO = DATA.categoriasGasto;
    const CATEGORIAS_CUENTAS = DATA.categoriasCuentas;
    
    // 2. Elementos del DOM para Métricas (dentro del gestor-modal-content)
    const totalEgresosEl = document.getElementById('total-egresos');
    const totalPagadoEl = document.getElementById('total-pagado');
    const totalAdeudadoEl = document.getElementById('total-adeudado');

    // Otros elementos del DOM del Gestor
    const tabCuentas = document.getElementById('tab-cuentas');
    const tabGastos = document.getElementById('tab-gastos');
    const cuentasTimeline = document.getElementById('cuentas-timeline');
    const gastosTimeline = document.getElementById('gastos-timeline');
    const searchInput = document.getElementById('search-input'); 

    // Asignación de funciones al ámbito global (window) para que el HTML inyectado las reconozca
    window.filtrarYRedibujar = filtrarYRedibujar;
    window.marcarComoPagada = marcarComoPagada;
    window.eliminarTransaccion = eliminarTransaccion;
    window.mostrarModal = mostrarModal;
    
    // 3. Gestión de Datos (SUPABASE - GASTOS)
    async function obtenerTransacciones() {
        try {
            const { data, error } = await supabaseClient
                .from(TABLE_GASTOS)
                .select('*')
                .not('tipo', 'eq', 'ingreso'); 

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error("Error al obtener transacciones:", error.message);
            return [];
        }
    }
    
    async function calcularTotalesEgresos() {
        const transacciones = await obtenerTransacciones();
        let totalEgresos = 0;
        let totalAdeudado = 0;

        transacciones.forEach(t => {
            const monto = parseFloat(t.monto) || 0; 
            if (t.tipo === 'gasto') {
                totalEgresos += monto; 
            }
            if (t.tipo === 'cuenta_pagar' && t.pagada === false) {
                totalAdeudado += monto;
            }
        });

        const totalPagadoReal = transacciones.filter(t => t.tipo === 'gasto' && t.pagada === true)
                                            .reduce((sum, t) => sum + (parseFloat(t.monto) || 0), 0);

        return { totalEgresos, totalPagado: totalPagadoReal, totalAdeudado };
    }

    async function actualizarMetricasGlobales() {
        const { totalEgresos, totalPagado, totalAdeudado } = await calcularTotalesEgresos();

        const format = (monto) => `$${monto.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
        
        totalEgresosEl.textContent = format(totalEgresos);
        totalPagadoEl.textContent = format(totalPagado);
        totalAdeudadoEl.textContent = format(totalAdeudado);
    }

    async function marcarComoPagada(id) {
        const transacciones = await obtenerTransacciones();
        const cuenta = transacciones.find(t => t.id === id);

        if (!cuenta || cuenta.tipo !== 'cuenta_pagar' || cuenta.pagada) {
                console.warn("Intento de pagar una cuenta inválida o ya pagada.");
                return;
        }

        if (!confirm(`¿Estás seguro de que quieres marcar el pago de $${cuenta.monto} de ${cuenta.categoria} como GASTO pagado?`)) {
            return;
        }

        const datosPago = { 
            tipo: 'gasto', 
            pagada: true, 
            fecha_pago: new Date().toISOString(),
            fecha_mod: new Date().toISOString(),
            descripcion: `(PAGADO) ${cuenta.descripcion || cuenta.categoria} (Origen: Cuenta por Pagar)`
        };
        
        const { error } = await supabaseClient
            .from(TABLE_GASTOS)
            .update(datosPago)
            .eq('id', id);

        if (error) {
            console.error("Error al convertir la cuenta a Gasto:", error.message);
            alert("Error al registrar el pago. Revisa la consola.");
            return;
        }

        alert("Pago registrado y actualizado a Gasto correctamente.");

        await actualizarMetricasGlobales();
        filtrarYRedibujar(); 
    }

    async function guardarOActualizarTransaccion(transaccionData, id = null) {
        
        const montoActual = parseFloat(transaccionData.monto);
        
        if (id) {
            const transacciones = await obtenerTransacciones();
            const transaccionOriginal = transacciones.find(t => t.id === id);

            if (transaccionOriginal && transaccionOriginal.tipo === 'gasto' && transaccionOriginal.pagada === true) {
                transaccionData.monto = parseFloat(transaccionOriginal.monto); 
                if (montoActual !== transaccionData.monto) {
                    alert(`El monto de un gasto ya pagado no puede modificarse. Se guardarán los demás campos.`);
                }
            } else {
                transaccionData.monto = montoActual;
            }
            
            const { error } = await supabaseClient
                .from(TABLE_GASTOS)
                .update({ 
                    ...transaccionData, 
                    fecha_mod: new Date().toISOString() 
                })
                .eq('id', id);
                
            if (error) {
                console.error("Error al actualizar la transacción:", error.message);
                alert("Error al guardar cambios. Revisa la consola.");
                return;
            }
        } else {
            transaccionData.monto = montoActual;
            
            if (transaccionData.tipo === 'cuenta_pagar') {
                transaccionData.pagada = false; 
            } else {
                transaccionData.pagada = null; 
            }

            transaccionData.fecha_creacion = new Date().toISOString();
            
            const { error } = await supabaseClient
                .from(TABLE_GASTOS)
                .insert([transaccionData]);

            if (error) {
                console.error("Error al insertar la transacción:", error.message);
                alert("Error al registrar la transacción. Revisa la consola.");
                return;
            }
        }

        await actualizarMetricasGlobales();
        filtrarYRedibujar();
    }

    async function eliminarTransaccion(id) {
        const transacciones = await obtenerTransacciones();
        const transaccionAEliminar = transacciones.find(t => t.id === id);

        let confirmMessage = "¿Estás seguro de que quieres eliminar esta transacción?";
        
        if (transaccionAEliminar && transaccionAEliminar.tipo === 'gasto' && transaccionAEliminar.pagada) {
            confirmMessage = "⚠️ ADVERTENCIA: Esta transacción fue una cuenta pagada y se ha convertido en un Gasto. Si la eliminas, se borrará el registro de pago real. ¿Continuar?";
        } else if (transaccionAEliminar && transaccionAEliminar.tipo === 'cuenta_pagar' && transaccionAEliminar.pagada === false) {
            confirmMessage = "¿Estás seguro de que quieres eliminar esta cuenta por pagar pendiente?";
        }

        if (!confirm(confirmMessage)) return;
        
        const { error } = await supabaseClient
            .from(TABLE_GASTOS)
            .delete()
            .eq('id', id);
        
        if (error) {
            console.error("Error al eliminar la transacción:", error.message);
            alert("Error al eliminar la transacción. Revisa la consola.");
            return;
        }

        await actualizarMetricasGlobales();
        filtrarYRedibujar();
    }

    function filtrarYRedibujar() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        obtenerTransacciones().then(todasLasTransacciones => {
            const activeTabButton = document.querySelector('#gestor-content .tab-button.border-b-2:not(.border-transparent)');
            if (!activeTabButton) return;
            
            const tabTipo = activeTabButton.id.replace('tab-', '');
            
            let transaccionesFiltradasPorTipo = todasLasTransacciones.filter(t => {
                if (tabTipo === 'cuentas') {
                    return t.tipo === 'cuenta_pagar' && t.pagada === false;
                } else {
                    return t.tipo === 'gasto';
                }
            });

            let transaccionesFinales = transaccionesFiltradasPorTipo;

            if (searchTerm) {
                transaccionesFinales = transaccionesFiltradasPorTipo.filter(t => {
                    const descripcion = (t.descripcion || '').toLowerCase();
                    const categoria = (t.categoria || '').toLowerCase();
                    
                    return categoria.includes(searchTerm) || descripcion.includes(searchTerm);
                });
            }

            dibujarTimeline(tabTipo, transaccionesFinales);
        });
    }


    // 4. Lógica del Modal CRUD
    function cerrarModal() {
        modalContent.classList.remove('scale-100', 'opacity-100');
        modalContent.classList.add('scale-95', 'opacity-0');
        
        setTimeout(() => { 
            modalContainer.classList.remove('flex');
            modalContainer.classList.add('hidden'); 
        }, 300);
    }
    window.cerrarModal = cerrarModal; // Exponer para el botón de cancelar

    async function mostrarModal(tipo, idTransaccion = null) {
        
        let categorias, color, titulo, labelFecha;
        
        if (tipo === 'gasto') { categorias = CATEGORIAS_GASTO; color = 'red'; titulo = 'Gasto'; labelFecha = 'Fecha del Gasto'; }
        else { categorias = CATEGORIAS_CUENTAS; color = 'blue'; titulo = 'Cuenta por Pagar'; labelFecha = 'Fecha y Hora de Vencimiento'; }
        
        let transaccionAEditar = null;
        let montoBloqueado = false; 

        if (idTransaccion) {
            const transacciones = await obtenerTransacciones();
            transaccionAEditar = transacciones.find(t => t.id === idTransaccion);
            
            if (transaccionAEditar && transaccionAEditar.tipo === 'gasto' && transaccionAEditar.pagada === true) {
                montoBloqueado = true;
                titulo = 'Gasto (Pago Finalizado)';
            }
        }
        
        if (montoBloqueado && idTransaccion) {
            alert('No se permite la edición de gastos que provienen de cuentas ya pagadas.');
            return;
        }

        const montoValue = transaccionAEditar && transaccionAEditar.monto !== null 
                            ? parseFloat(transaccionAEditar.monto).toFixed(2) 
                            : '';

        const fechaDefault = transaccionAEditar && transaccionAEditar.fecha_programada 
                            ? transaccionAEditar.fecha_programada.substring(0, 16) 
                            : new Date().toISOString().substring(0, 16);
        
        const montoDisabled = montoBloqueado ? 'disabled class="mt-1 block w-full border border-gray-300 rounded-md shadow-inner p-3 bg-gray-100 cursor-not-allowed"' :
                                                `class="mt-1 block w-full border border-gray-300 rounded-md shadow-inner p-3 focus:ring-${color}-500 focus:border-${color}-500"`;


        modalContent.innerHTML = `
            <h2 class="text-2xl font-bold mb-6 text-gray-800">${idTransaccion ? 'Editar' : 'Registrar'} ${titulo}</h2>
            <form id="formulario-transaccion">
                <input type="hidden" id="transaccion-id" value="${idTransaccion || ''}">
                <input type="hidden" id="transaccion-tipo" value="${tipo}">
                
                <div class="mb-4">
                    <label for="monto" class="block text-sm font-medium text-gray-700">Monto ($) ${montoBloqueado ? '<span class="text-xs text-red-500">(No editable)</span>' : ''}</label>
                    <input type="number" step="0.01" min="0.01" id="monto" name="monto" required 
                        value="${montoValue}"
                        ${montoDisabled}>
                </div>

                <div class="mb-4">
                    <label for="fecha-programada" class="block text-sm font-medium text-gray-700">${labelFecha}</label>
                    <input type="datetime-local" id="fecha-programada" name="fecha-programada" required 
                        value="${fechaDefault}"
                        class="mt-1 block w-full border border-gray-300 rounded-md shadow-inner p-3 focus:ring-${color}-500 focus:border-${color}-500">
                </div>
                
                <div class="mb-4">
                    <label for="categoria" class="block text-sm font-medium text-gray-700">Categoría</label>
                    <select id="categoria" name="categoria" required
                            class="mt-1 block w-full border border-gray-300 rounded-md shadow-inner p-3 bg-white focus:ring-${color}-500 focus:border-${color}-500">
                        <option value="" disabled>Selecciona una categoría</option>
                        ${categorias.map(cat => `<option value="${cat}" ${transaccionAEditar && transaccionAEditar.categoria === cat ? 'selected' : ''}>${cat}</option>`).join('')}
                    </select>
                </div>
                
                <div class="mb-6">
                    <label for="descripcion" class="block text-sm font-medium text-gray-700">Descripción</label>
                    <input type="text" id="descripcion" name="descripcion" 
                        value="${transaccionAEditar ? transaccionAEditar.descripcion : ''}"
                        class="mt-1 block w-full border border-gray-300 rounded-md shadow-inner p-3 focus:ring-${color}-500 focus:border-${color}-500">
                </div>
                
                <div class="flex justify-end space-x-3 mt-6">
                    <button type="button" id="btn-cerrar-modal" class="bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium py-2 px-4 rounded transition duration-150">
                        Cancelar
                    </button>
                    <button type="submit" class="bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-4 rounded transition duration-150 shadow-md">
                        Guardar Cambios
                    </button>
                </div>
            </form>
        `;

        // Agregar Listeners al modal de CRUD
        document.getElementById('formulario-transaccion').addEventListener('submit', async (e) => {
            e.preventDefault();
            const monto = document.getElementById('monto').value; 
            const categoria = document.getElementById('categoria').value;
            const descripcion = document.getElementById('descripcion').value;
            const fechaProgramada = document.getElementById('fecha-programada').value;
            const currentId = document.getElementById('transaccion-id').value;

            if ((!montoBloqueado && monto) || montoBloqueado) {
                if (categoria && fechaProgramada) {
                    const data = { tipo, monto, categoria, descripcion, fecha_programada: fechaProgramada };
                    await guardarOActualizarTransaccion(data, currentId ? currentId : null);
                    cerrarModal();
                }
            }
        });

        document.getElementById('btn-cerrar-modal').addEventListener('click', cerrarModal);

        modalContainer.classList.remove('hidden');
        modalContainer.classList.add('flex');

        setTimeout(() => {
            modalContent.classList.remove('scale-95', 'opacity-0');
            modalContent.classList.add('scale-100', 'opacity-100');
        }, 10);
    }

    document.getElementById('btn-cuenta-pagar').addEventListener('click', () => mostrarModal('cuenta_pagar'));
    document.getElementById('btn-gasto').addEventListener('click', () => mostrarModal('gasto'));


    // 5. Dibujar Timelines
    function dibujarTimeline(tabTipo, transacciones = []) {
        const tipo = tabTipo === 'cuentas' ? 'cuenta_pagar' : 'gasto';
        const contenedor = document.getElementById(`${tabTipo}-timeline`);
        
        let transaccionesADibujar = transacciones;

        // Lógica de Ordenamiento AVANZADA para Cuentas por Pagar PENDIENTES
        if (tipo === 'cuenta_pagar') {
            const ahora = Date.now();
            const MS_POR_DIA = 86400000;
            
            const criticos = []; 
            const normales = []; 

            transaccionesADibujar.forEach(t => {
                const fechaProgramada = new Date(t.fecha_programada); 
                if (isNaN(fechaProgramada.getTime())) return; 
                
                const diffMs = fechaProgramada.getTime() - ahora;
                    
                if (diffMs < -MS_POR_DIA) { 
                    criticos.push(t);
                } else {
                    normales.push(t);
                }
            });

            criticos.sort((a, b) => new Date(a.fecha_programada) - new Date(b.fecha_programada));
            normales.sort((a, b) => new Date(a.fecha_programada) - new Date(b.fecha_programada));

            transaccionesADibujar = criticos.concat(normales);
        } else {
            transaccionesADibujar.sort((a, b) => new Date(b.fecha_pago || b.fecha_creacion) - new Date(a.fecha_pago || a.fecha_creacion));
        }

        // 3. Agrupar por mes
        const gruposPorMes = transaccionesADibujar.reduce((grupos, t) => {
            const fechaBase = t.fecha_pago || t.fecha_programada || t.fecha_creacion;
            if (!fechaBase) return grupos;
            
            const fecha = new Date(fechaBase); 
            const mesAnio = fecha.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
            
            if (!grupos[mesAnio]) grupos[mesAnio] = [];
            grupos[mesAnio].push(t);
            return grupos;
        }, {});

        let html = '';
        
        if (transaccionesADibujar.length === 0) {
            const mensaje = (searchInput.value.trim() === '') 
                ? `No hay ${tipo.replace('_', ' ')}s registrados aún.` 
                : `No se encontraron resultados para la búsqueda.`;
            html = `<p class="text-center text-gray-500 p-8">${mensaje}</p>`;
        } else {
            for (const [mesAnio, lista] of Object.entries(gruposPorMes)) {
                
                let totalMes = lista.reduce((sum, t) => sum + (parseFloat(t.monto) || 0), 0).toFixed(2);
                
                const color = tipo === 'gasto' ? 'red' : 'blue';
                const labelTotal = tipo === 'cuenta_pagar' ? 'Total Pendiente' : 'Total Gastado';

                html += `
                    <div class="bg-gray-200 p-3 rounded-t-lg mt-6 shadow-sm flex justify-between items-center">
                        <h3 class="text-lg font-semibold text-gray-700">${mesAnio.charAt(0).toUpperCase() + mesAnio.slice(1)}</h3>
                        <span class="text-sm font-bold text-${color}-600">${labelTotal}: $${totalMes.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>
                    </div>
                    <div class="space-y-1 pb-4">
                `;

                lista.forEach(t => {
                    const monto = parseFloat(t.monto) || 0;
                    let estiloMonto = `text-${color}-700`;
                    let claseItem = `border-l-4 border-${color}-400`;
                    let infoVencimiento = '';
                    let botonesAccion = '';
                    let botonesCrud = ''; 

                    const fechaBase = t.fecha_pago || t.fecha_programada || t.fecha_creacion;
                    const fechaProgramada = new Date(fechaBase);
                    const fechaDisplay = fechaProgramada.toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

                    if (tipo === 'cuenta_pagar') {
                        const ahora = Date.now();
                        const diffMs = fechaProgramada.getTime() - ahora;
                        const diffDays = diffMs / (1000 * 60 * 60 * 24);
                        const MS_POR_DIA = 86400000;

                        if (diffMs < -MS_POR_DIA) { 
                            claseItem = 'border-l-4 border-red-500 bg-red-50 neon-red';
                            estiloMonto = 'text-red-700';
                            infoVencimiento = `<span class="text-xs font-bold text-red-600">⚠️ VENCIDO CRÍTICO (${fechaProgramada.toLocaleDateString()})</span>`;
                        } else if (diffMs < 0) { 
                            claseItem = 'border-l-4 border-red-500 bg-red-100';
                            estiloMonto = 'text-red-700';
                            infoVencimiento = `<span class="text-xs font-bold text-red-600">🛑 VENCIDO HOY</span>`;
                        } else if (diffDays <= 3) { 
                            claseItem = 'border-l-4 border-orange-500 bg-orange-100';
                            estiloMonto = 'text-orange-700';
                            infoVencimiento = `<span class="text-xs font-bold text-orange-600">🟡 PAGO PRÓXIMO (${Math.ceil(diffDays)} DÍAS)</span>`;
                        } else { 
                            claseItem = 'border-l-4 border-blue-400';
                            infoVencimiento = `<span class="text-xs font-bold text-gray-500">PENDIENTE</span>`;
                        }

                        botonesAccion = `
                            <button onclick="window.marcarComoPagada('${t.id}')" class="bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-1 px-2 rounded transition duration-150 shadow-md transform scale-90" title="Marcar como Pagada">
                                PAGAR
                            </button>
                        `;
                        
                        botonesCrud = `
                            <button onclick="window.mostrarModal('${tipo}', '${t.id}')" class="text-blue-500 hover:text-blue-700 p-1" title="Editar">
                                ✏️
                            </button>
                            <button onclick="window.eliminarTransaccion('${t.id}')" class="text-red-500 hover:text-red-700 p-1" title="Eliminar">
                                🗑️
                            </button>
                        `;
                        
                    } else {
                        // Lógica para HISTORIAL DE GASTOS
                        claseItem = t.pagada ? 'border-l-4 border-green-500 bg-green-50' : 'border-l-4 border-red-400';
                        estiloMonto = t.pagada ? 'text-green-700' : 'text-red-700';
                        infoVencimiento = t.pagada ? 
                            `<span class="text-xs font-bold text-green-600">PAGADO (Origen: Cuenta Pagar)</span>` : 
                            `<span class="text-xs font-bold text-red-600">GASTO DIRECTO</span>`;
                        
                        
                        if (!t.pagada) { // CRUD solo para Gastos Directos
                            botonesCrud = `
                                <button onclick="window.mostrarModal('${tipo}', '${t.id}')" class="text-blue-500 hover:text-blue-700 p-1" title="Editar">
                                    ✏️
                                </button>
                                <button onclick="window.eliminarTransaccion('${t.id}')" class="text-red-500 hover:text-red-700 p-1" title="Eliminar">
                                    🗑️
                                </button>
                            `;
                        }
                    }
                    
                    const idDisplay = `<p class="text-xs text-gray-300">ID: ${t.id}</p>`;


                    html += `
                        <div class="flex justify-between items-center p-3 bg-white ${claseItem} rounded-sm shadow-sm group">
                            <div class="flex-grow">
                                <p class="font-bold text-gray-800">${t.categoria}</p>
                                <p class="text-xs text-gray-500 truncate">${t.descripcion || 'Sin descripción'}</p>
                                ${infoVencimiento}
                                ${idDisplay}
                            </div>
                            <div class="flex-shrink-0 text-right ml-4">
                                <p class="font-extrabold ${estiloMonto}">$${monto.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</p>
                                <p class="text-xs text-gray-400">${fechaDisplay}</p>
                            </div>
                            
                            <div class="ml-4 flex space-x-2 flex-col sm:flex-row sm:space-x-2 sm:opacity-0 group-hover:opacity-100 transition duration-300">
                                ${botonesAccion}
                                ${botonesCrud}
                            </div>
                        </div>
                    `;
                });

                html += `</div>`;
            }
        }

        contenedor.innerHTML = html;
    }

    // 6. Lógica de Taps 
    function inicializarTaps() {
        const tabs = [
            { id: 'cuentas', elem: tabCuentas, color: 'blue', tipo: 'cuenta_pagar', container: cuentasTimeline },
            { id: 'gastos', elem: tabGastos, color: 'red', tipo: 'gasto', container: gastosTimeline }
        ];

        function cambiarTab(tabId) {
            tabs.forEach(tab => {
                tab.elem.classList.remove(`border-${tab.color}-500`, `text-${tab.color}-600`);
                tab.elem.classList.add('border-transparent', 'text-gray-500');
                tab.container.classList.add('hidden');
            });

            const activeTab = tabs.find(tab => tab.id === tabId);
            if (activeTab) {
                activeTab.elem.classList.remove('border-transparent', 'text-gray-500');
                activeTab.elem.classList.add(`border-${activeTab.color}-500`, `text-${activeTab.color}-600`);
                activeTab.container.classList.remove('hidden');
                
                filtrarYRedibujar(); 
            }
        }

        tabs.forEach(tab => {
            tab.elem.addEventListener('click', () => cambiarTab(tab.id));
        });

        if (searchInput) {
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    filtrarYRedibujar();
                }
            });
        }


        cambiarTab('cuentas');
    }

    // 7. Inicialización del Gestor
    actualizarMetricasGlobales();
    inicializarTaps();
}

// ----------------------------------------------------------------------
// ** FIN: Funciones del Gestor de Gastos (Inicialización) **
// ----------------------------------------------------------------------

// 8. Punto de entrada de la aplicación
document.addEventListener('DOMContentLoaded', initializeApp);
