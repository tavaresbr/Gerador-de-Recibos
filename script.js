document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const form = document.getElementById('receipt-form');
    const inputs = {
        payer: document.getElementById('payer-name'),
        receiver: document.getElementById('receiver-name'),
        amount: document.getElementById('amount'),
        date: document.getElementById('date'),
        reference: document.getElementById('reference')
    };

    const preview = {
        payer: document.getElementById('preview-payer'),
        receiver: document.getElementById('preview-receiver'),
        amount: document.getElementById('preview-amount'),
        amountText: document.getElementById('preview-amount-text'),
        reference: document.getElementById('preview-reference'),
        date: document.getElementById('preview-date'),
        city: document.getElementById('preview-city'),
        id: document.getElementById('preview-id')
    };

    const btnClear = document.getElementById('btn-clear');
    const btnPrint = document.getElementById('btn-print');
    const btnSave = document.getElementById('btn-save');
    const historySection = document.querySelector('.history-section');
    const historyList = document.getElementById('history-list');

    // Navigation Elements
    const navBtns = document.querySelectorAll('.nav-btn');
    const viewSections = document.querySelectorAll('.view-section');

    // Entity Elements
    const clientsList = document.getElementById('clients-list');
    const suppliersList = document.getElementById('suppliers-list');

    // Client Form Elements
    const btnAddClient = document.getElementById('btn-add-client');
    const clientInputs = {
        name: document.getElementById('client-name'),
        cpf: document.getElementById('client-cpf'),
        cep: document.getElementById('client-cep'),
        street: document.getElementById('client-street'),
        number: document.getElementById('client-number'),
        neighborhood: document.getElementById('client-neighborhood'),
        city: document.getElementById('client-city'),
        state: document.getElementById('client-state')
    };

    // Supplier Form Elements (Simple for now)
    const btnAddSupplier = document.getElementById('btn-add-supplier');
    const inputNewSupplier = document.getElementById('new-supplier-name');

    const datalistPayers = document.getElementById('payers-list');
    const datalistReceivers = document.getElementById('receivers-list');

    // Initialization
    const today = new Date().toISOString().split('T')[0];
    inputs.date.value = today;
    updatePreview();
    loadHistory();
    loadEntities('clients');
    loadEntities('suppliers');

    // Navigation Logic
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update Nav
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update View
            const viewId = `view-${btn.dataset.view}`;
            viewSections.forEach(section => {
                if (section.id === viewId) {
                    section.classList.add('active');
                } else {
                    section.classList.remove('active');
                }
            });
        });
    });

    // Event Listeners
    Object.values(inputs).forEach(input => {
        input.addEventListener('input', updatePreview);
    });

    inputs.amount.addEventListener('input', (e) => {
        formatCurrencyInput(e.target);
        updatePreview();
    });

    btnClear.addEventListener('click', clearForm);

    if (btnSave) {
        btnSave.addEventListener('click', () => {
            saveReceipt();
            alert('Recibo salvo com sucesso!');
        });
    }

    if (btnPrint) {
        btnPrint.addEventListener('click', () => {
            window.print();
        });
    }

    // CEP Lookup
    if (clientInputs.cep) {
        clientInputs.cep.addEventListener('blur', async (e) => {
            const cep = e.target.value.replace(/\D/g, '');
            if (cep.length === 8) {
                try {
                    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                    const data = await response.json();
                    if (!data.erro) {
                        clientInputs.street.value = data.logradouro;
                        clientInputs.neighborhood.value = data.bairro;
                        clientInputs.city.value = data.localidade;
                        clientInputs.state.value = data.uf;
                        clientInputs.number.focus();
                    } else {
                        alert('CEP não encontrado.');
                    }
                } catch (error) {
                    console.error('Erro ao buscar CEP:', error);
                    alert('Erro ao buscar CEP.');
                }
            }
        });
    }

    // Add Entity Events
    if (btnAddClient) {
        btnAddClient.addEventListener('click', () => {
            const clientData = {
                name: clientInputs.name.value,
                cpf: clientInputs.cpf.value,
                cep: clientInputs.cep.value,
                street: clientInputs.street.value,
                number: clientInputs.number.value,
                neighborhood: clientInputs.neighborhood.value,
                city: clientInputs.city.value,
                state: clientInputs.state.value
            };
            addEntity('clients', clientData);
        });
    }

    if (btnAddSupplier) {
        btnAddSupplier.addEventListener('click', () => {
            addEntity('suppliers', { name: inputNewSupplier.value });
        });
    }

    // Functions
    function updatePreview() {
        // Update simple fields
        preview.payer.textContent = inputs.payer.value || 'Nome do Pagador';
        preview.receiver.textContent = inputs.receiver.value || 'Nome do Beneficiário';
        preview.reference.textContent = inputs.reference.value || 'Serviços prestados...';

        // Update Date
        if (inputs.date.value) {
            const [year, month, day] = inputs.date.value.split('-');
            preview.date.textContent = `${day}/${month}/${year}`;
        } else {
            preview.date.textContent = '--/--/----';
        }

        // Update Amount
        const amountValue = inputs.amount.value;
        preview.amount.textContent = amountValue || 'R$ 0,00';

        if (amountValue) {
            preview.amountText.textContent = `(valor acima)`;
        } else {
            preview.amountText.textContent = '(zero reais)';
        }
    }

    function formatCurrencyInput(input) {
        let value = input.value.replace(/\D/g, '');
        value = (Number(value) / 100).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });
        input.value = value;
    }

    function clearForm() {
        form.reset();
        inputs.date.value = today;
        updatePreview();
    }

    // Entity Functions
    function addEntity(type, data) {
        // Handle both simple string input (legacy/supplier) and object input (client)
        const name = typeof data === 'string' ? data : data.name;

        if (!name || !name.trim()) {
            alert('Nome é obrigatório!');
            return;
        }

        const entities = JSON.parse(localStorage.getItem(type) || '[]');

        const newEntity = {
            id: Date.now(),
            ...((typeof data === 'object') ? data : { name: name.trim() })
        };

        entities.push(newEntity);
        localStorage.setItem(type, JSON.stringify(entities));

        // Clear inputs
        if (type === 'clients') {
            Object.values(clientInputs).forEach(input => input.value = '');
        } else {
            inputNewSupplier.value = '';
        }

        loadEntities(type);
    }

    function loadEntities(type) {
        const entities = JSON.parse(localStorage.getItem(type) || '[]');
        const listElement = type === 'clients' ? clientsList : suppliersList;
        const datalistElement = type === 'clients' ? datalistPayers : datalistReceivers;

        if (!listElement || !datalistElement) return;

        // Update List
        listElement.innerHTML = '';
        entities.forEach(entity => {
            const li = document.createElement('li');
            li.className = 'entity-item';

            let infoHtml = `<span>${entity.name}</span>`;
            if (type === 'clients' && entity.cpf) {
                infoHtml += `<span style="font-size: 0.8em; color: #666; margin-left: 10px;">(CPF: ${entity.cpf})</span>`;
            }

            li.innerHTML = `
                <div>${infoHtml}</div>
                <div class="entity-actions">
                    <button class="btn-icon" onclick="editEntity('${type}', ${entity.id})">✎</button>
                    <button class="btn-icon delete" onclick="deleteEntity('${type}', ${entity.id})">🗑</button>
                </div>
            `;
            listElement.appendChild(li);
        });

        // Update Datalist for Autocomplete
        datalistElement.innerHTML = '';
        entities.forEach(entity => {
            const option = document.createElement('option');
            option.value = entity.name;
            datalistElement.appendChild(option);
        });
    }

    // History Functions
    function saveReceipt() {
        if (!inputs.payer.value || !inputs.amount.value) {
            alert('Preencha pelo menos o Pagador e o Valor.');
            return;
        }

        const receipt = {
            id: Date.now(),
            payer: inputs.payer.value,
            receiver: inputs.receiver.value,
            amount: inputs.amount.value,
            date: inputs.date.value,
            reference: inputs.reference.value,
            timestamp: new Date().toLocaleString()
        };

        const history = JSON.parse(localStorage.getItem('receipts') || '[]');
        history.unshift(receipt);
        localStorage.setItem('receipts', JSON.stringify(history));

        loadHistory();
    }

    function loadHistory() {
        const history = JSON.parse(localStorage.getItem('receipts') || '[]');

        if (history.length > 0) {
            if (historySection) historySection.style.display = 'block';
            if (historyList) {
                historyList.innerHTML = '';

                history.forEach(receipt => {
                    const item = document.createElement('div');
                    item.className = 'history-item';
                    item.innerHTML = `
                        <div class="history-info">
                            <h4>${receipt.payer}</h4>
                            <p>${receipt.amount} - ${new Date(receipt.date).toLocaleDateString('pt-BR')}</p>
                        </div>
                        <div class="history-actions">
                            <button class="btn btn-sm btn-secondary" onclick="loadReceipt(${receipt.id})">Carregar</button>
                            <button class="btn btn-sm btn-secondary" style="color: #ef4444; border-color: #ef4444;" onclick="deleteReceipt(${receipt.id})">Excluir</button>
                        </div>
                    `;
                    historyList.appendChild(item);
                });
            }
        } else {
            if (historySection) historySection.style.display = 'none';
        }
    }

    // Expose global functions for inline onclick handlers
    window.loadReceipt = function (id) {
        const history = JSON.parse(localStorage.getItem('receipts') || '[]');
        const receipt = history.find(r => r.id === id);

        if (receipt) {
            inputs.payer.value = receipt.payer;
            inputs.receiver.value = receipt.receiver;
            inputs.amount.value = receipt.amount;
            inputs.date.value = receipt.date;
            inputs.reference.value = receipt.reference;
            updatePreview();

            // Switch to Receipt view if not active
            const receiptBtn = document.querySelector('.nav-btn[data-view="receipt"]');
            if (receiptBtn) receiptBtn.click();

            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    window.deleteReceipt = function (id) {
        if (confirm('Tem certeza que deseja excluir este recibo?')) {
            let history = JSON.parse(localStorage.getItem('receipts') || '[]');
            history = history.filter(r => r.id !== id);
            localStorage.setItem('receipts', JSON.stringify(history));
            loadHistory();
        }
    };

    window.deleteEntity = function (type, id) {
        if (confirm('Tem certeza que deseja excluir?')) {
            let entities = JSON.parse(localStorage.getItem(type) || '[]');
            entities = entities.filter(e => e.id !== id);
            localStorage.setItem(type, JSON.stringify(entities));
            loadEntities(type);
        }
    };

    window.editEntity = function (type, id) {
        const entities = JSON.parse(localStorage.getItem(type) || '[]');
        const entity = entities.find(e => e.id === id);

        if (entity) {
            // For now, simple prompt edit for name only to avoid complex UI logic in this iteration
            // Ideally, this would populate the form fields
            if (type === 'clients') {
                // Populate form for editing
                document.getElementById('client-name').value = entity.name || '';
                document.getElementById('client-cpf').value = entity.cpf || '';
                document.getElementById('client-cep').value = entity.cep || '';
                document.getElementById('client-street').value = entity.street || '';
                document.getElementById('client-number').value = entity.number || '';
                document.getElementById('client-neighborhood').value = entity.neighborhood || '';
                document.getElementById('client-city').value = entity.city || '';
                document.getElementById('client-state').value = entity.state || '';

                // Change button to update (simplified: just delete old and add new on save, or advanced logic)
                // For simplicity in this "edit" prompt flow, we'll just alert user to edit in form and save as new, 
                // OR we can implement a proper edit mode. 
                // Let's implement a "Delete and Repopulate" strategy for simplicity as it acts like an edit.

                if (confirm('Deseja carregar os dados deste cliente para edição? (Isso removerá o registro atual da lista para que você possa salvar o atualizado)')) {
                    deleteEntity(type, id); // Remove old
                    // Form is already populated above
                    // Switch to Clients view if not active (it should be)
                }

            } else {
                const newName = prompt('Novo nome:', entity.name);
                if (newName && newName.trim()) {
                    entity.name = newName.trim();
                    localStorage.setItem(type, JSON.stringify(entities));
                    loadEntities(type);
                }
            }
        }
    };
});
