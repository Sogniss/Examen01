
// Aquí le damos nombre a nuestra base de datos, el nombre de la tabla y la versión
const DB_NAME = 'tareitas-db';  
const STORE = 'tareas';         
const VERSION = 1;              

let db;               
let editId = null;   


// del html

// Agarramos los elementos que vamos a usar
const formulario = document.querySelector('#formtareas'); // formulario
const btnEnvio = document.querySelector('#btnGuardar');   // botón principal

// Seleccionamos directamente el tbody donde van a ir las filas
const listaEl = document.querySelector('#lista tbody'); 

// Guardamos los campos para acceder fácil
const campos = {
    IdTarea: document.querySelector('#idtarea'),
    Tarea: document.querySelector('#nombretarea'),
    accion: document.querySelector('#accion'),
    completa: document.querySelector('#completa')
};

// ===============================
// 3. ABRIR (O CREAR) LA BASE DE DATOS
// ===============================
async function abrirDB() {
    db = await idb.openDB(DB_NAME, VERSION, {
        upgrade(db) {
            if (!db.objectStoreNames.contains(STORE)) {
                // 🌱 Creamos la "tabla" si no existe
                db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
                console.log("Tabla creada!");
            }
        }
    });
    console.log("DB lista!");
}

// ===============================
// 4. CRUD (Crear, Leer, Actualizar, Borrar)
// ===============================

// Crear un registro
async function crearRegistro(datos) {
    const tx = db.transaction(STORE, 'readwrite'); // abrimos transacción
    const id = await tx.store.add(datos);          // guardamos los datos
    await tx.done;                                // esperamos que termine
    return id;                                     // devolvemos el ID generado
}

// Leer todas las tareas
async function leerTodos() {
    const tx = db.transaction(STORE, 'readonly');
    const tareas = await tx.store.getAll();
    await tx.done;
    return tareas;
}

// Leer un solo registro (para editar)
async function leerPorId(id) {
    const tx = db.transaction(STORE, 'readonly');
    const reg = await tx.store.get(id); 
    await tx.done;
    return reg;
}

// Actualizar un registro existente
async function actualizarRegistro(datos) {
    const tx = db.transaction(STORE, 'readwrite');
    await tx.store.put(datos);
    await tx.done;
}

// Borrar un registro
async function borrarRegistro(id) {
    const tx = db.transaction(STORE, 'readwrite');
    await tx.store.delete(id);
    await tx.done;
}

// 5. PINTAR LA LISTA DE TAREAS

async function pintarLista() {
    const tareas = await leerTodos();
    listaEl.innerHTML = ''; // limpiamos todo antes de volver a poner las cosas

    tareas.forEach(reg => {
        const tr = document.createElement('tr');
        

        // Solo 5 columnas exactas
        tr.innerHTML = `
            <td>${reg.id || ''}</td>
            <td>${reg.Tarea || ''}</td>
            <td>${reg.accion || ''}</td>
            <td>${reg.completa ? '✅ Completada' : '❌ Pendiente'}</td>
            <td class="actions-cell"></td>
        `;


        const actionsCell = tr.querySelector('.actions-cell');

        // botoncito para editar
        const btnEdit = document.createElement('button');
        btnEdit.textContent = 'Editar ✏️';
        btnEdit.classList.add('editar'); // estilo CSS
        btnEdit.onclick = () => cargarFormulario(reg.id); 

        // es el botoncito para borrar
        const btnDelete = document.createElement('button');
        btnDelete.textContent = 'Borrar 🗑️';
        btnDelete.classList.add('borrar'); // estilo CSS
        btnDelete.onclick = async () => {
            if (confirm(`¿Seguro que quieres borrar la tarea #${reg.id}?`)) {
                await borrarRegistro(reg.id);
                await pintarLista(); // refrescamos la lista
            }
        };

        actionsCell.append(btnEdit, btnDelete);
        listaEl.appendChild(tr); // agregamos la fila al tbody
    });
}

// ===============================
// 6. FORMULARIO - CREAR / EDITAR
// ===============================
formulario.addEventListener('submit', async e => {
    e.preventDefault(); // no se recarga

    const datos = {
        Tarea: campos.Tarea.value.trim(),
        accion: campos.accion.value.trim(),
        completa: campos.completa.checked 
    };

    // no dejamos campos vacíos
    if (!datos.Tarea || !datos.accion) {
        return alert("¡Debes completar los campos de Tarea y Acción! ⚠️");
    }

    // Si estamos editando, agregamos el id
    if (editId) datos.id = editId;

    // Guardar o actualizar según corresponda
    editId ? await actualizarRegistro(datos) : await crearRegistro(datos);

    // Limpiamos todo y actualizamos la UI
    editId = null;
 btnEnvio.textContent = 'Agregar Tarea';
  formulario.reset();
 await pintarLista();
});

// ===============================
// 7. CARGAR FORMULARIO PARA EDITAR
// ===============================
async function cargarFormulario(id) { 
const reg = await leerPorId(id); 
    
 if (reg) {
   editId = reg.id;
  campos.IdTarea.value = reg.id || '';
   campos.Tarea.value = reg.Tarea || '';
  campos.accion.value = reg.accion || '';
  campos.completa.checked = reg.completa || false;
 btnEnvio.textContent = 'Guardar cambios';
    } else {
        console.error("No se encontró el registro para editar.");
    }
}

// ===============================
// 8. INICIAR APP
// ===============================
window.addEventListener('DOMContentLoaded', async () => {
 await abrirDB();     // abrimos o creamos DB
await pintarLista(); // pintamos lo que hay
});
