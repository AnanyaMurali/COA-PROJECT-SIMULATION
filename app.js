// Application State
let currentAlgorithm = 'booth';
const algorithmData = {
    booth: {
        name: "Booth's Multiplication",
        description: "Multiplies two signed binary numbers using Booth's algorithm",
        label1: "Multiplicand",
        label2: "Multiplier",
        example: { num1: 7, num2: 3 }
    },
    'shift-add': {
        name: "Shift-Add Multiplication",
        description: "Multiplies unsigned binary numbers using shift and add method",
        label1: "Multiplicand",
        label2: "Multiplier",
        example: { num1: 6, num2: 5 }
    },
    restoring: {
        name: "Restoring Division",
        description: "Divides unsigned binary numbers with restoration step",
        label1: "Dividend",
        label2: "Divisor",
        example: { num1: 14, num2: 3 }
    },
    'non-restoring': {
        name: "Non-Restoring Division",
        description: "Divides binary numbers without restoration step",
        label1: "Dividend",
        label2: "Divisor",
        example: { num1: 14, num2: 3 }
    }
};

// Helper Functions
function decimalToBinary(num, bits) {
    if (num >= 0) {
        return num.toString(2).padStart(bits, '0');
    } else {
        // Two's complement for negative numbers
        const positive = Math.abs(num);
        let binary = positive.toString(2).padStart(bits, '0');
        // Invert bits
        binary = binary.split('').map(bit => bit === '0' ? '1' : '0').join('');
        // Add 1
        binary = addBinary(binary, '1'.padStart(bits, '0'));
        return binary;
    }
}

function binaryToDecimal(binary, isSigned = false) {
    if (!isSigned || binary[0] === '0') {
        return parseInt(binary, 2);
    } else {
        // Negative number in two's complement
        const inverted = binary.split('').map(bit => bit === '0' ? '1' : '0').join('');
        const magnitude = parseInt(inverted, 2) + 1;
        return -magnitude;
    }
}

function addBinary(a, b) {
    let result = '';
    let carry = 0;
    const maxLen = Math.max(a.length, b.length);
    a = a.padStart(maxLen, '0');
    b = b.padStart(maxLen, '0');
    
    for (let i = maxLen - 1; i >= 0; i--) {
        const sum = parseInt(a[i]) + parseInt(b[i]) + carry;
        result = (sum % 2) + result;
        carry = Math.floor(sum / 2);
    }
    
    return result.slice(-maxLen);
}

function subtractBinary(a, b) {
    // Subtract by adding two's complement
    const twos = twosComplement(b);
    return addBinary(a, twos);
}

function twosComplement(binary) {
    // Invert bits
    let inverted = binary.split('').map(bit => bit === '0' ? '1' : '0').join('');
    // Add 1
    return addBinary(inverted, '1'.padStart(binary.length, '0'));
}

function arithmeticRightShift(combined) {
    // Preserve sign bit (MSB)
    const signBit = combined[0];
    return signBit + combined.slice(0, -1);
}

function leftShift(a, q) {
    const combined = a + q;
    const shifted = combined.slice(1) + '0';
    return {
        a: shifted.slice(0, a.length),
        q: shifted.slice(a.length)
    };
}

function formatBinary(binary, groupSize = 4) {
    let result = '';
    for (let i = 0; i < binary.length; i++) {
        if (i > 0 && i % groupSize === 0) {
            result += ' ';
        }
        result += binary[i];
    }
    return result;
}

// Algorithm Implementations
function boothsAlgorithm(multiplicand, multiplier) {
    const isNegative = (multiplicand < 0) !== (multiplier < 0);
    const bits = Math.max(8, Math.ceil(Math.log2(Math.max(Math.abs(multiplicand), Math.abs(multiplier)) + 1)) + 1);
    
    let M = decimalToBinary(multiplicand, bits);
    let Q = decimalToBinary(multiplier, bits);
    let A = '0'.repeat(bits);
    let Q_1 = '0';
    let count = bits;
    
    const steps = [];
    steps.push({
        step: 'Initial',
        q0: Q[Q.length - 1],
        q_1: Q_1,
        operation: 'Initialize',
        a: A,
        q: Q,
        q1: Q_1,
        count: count
    });
    
    for (let i = 0; i < bits; i++) {
        const Q0 = Q[Q.length - 1];
        let operation = '';
        
        if (Q0 === '0' && Q_1 === '1') {
            // A = A + M
            A = addBinary(A, M);
            operation = 'A = A + M';
        } else if (Q0 === '1' && Q_1 === '0') {
            // A = A - M
            A = subtractBinary(A, M);
            operation = 'A = A - M';
        } else {
            operation = 'No operation';
        }
        
        steps.push({
            step: i + 1,
            q0: Q0,
            q_1: Q_1,
            operation: operation,
            a: A,
            q: Q,
            q1: Q_1,
            count: count
        });
        
        // Arithmetic right shift
        const combined = A + Q + Q_1;
        const shifted = arithmeticRightShift(combined);
        A = shifted.slice(0, bits);
        Q = shifted.slice(bits, 2 * bits);
        Q_1 = shifted[2 * bits];
        count--;
        
        steps.push({
            step: i + 1 + ' (shift)',
            q0: Q[Q.length - 1],
            q_1: Q_1,
            operation: 'Arithmetic right shift',
            a: A,
            q: Q,
            q1: Q_1,
            count: count
        });
    }
    
    const resultBinary = A + Q;
    const resultDecimal = binaryToDecimal(resultBinary, true);
    
    return {
        decimal: resultDecimal,
        binary: resultBinary,
        steps: steps,
        bits: bits,
        headers: ['Step', 'Q0', 'Q-1', 'Operation', 'A', 'Q', 'Q-1', 'Count']
    };
}

function shiftAddMultiplication(multiplicand, multiplier) {
    multiplicand = Math.abs(multiplicand);
    multiplier = Math.abs(multiplier);
    
    const bits = Math.max(8, Math.ceil(Math.log2(Math.max(multiplicand, multiplier) + 1)));
    
    let M = decimalToBinary(multiplicand, bits);
    let Q = decimalToBinary(multiplier, bits);
    let P = '0'.repeat(2 * bits);
    
    const steps = [];
    steps.push({
        step: 'Initial',
        bit: '-',
        product: P,
        multiplicand: M.padStart(2 * bits, '0'),
        operation: 'Initialize'
    });
    
    for (let i = 0; i < bits; i++) {
        const currentBit = Q[bits - 1 - i];
        let operation = '';
        
        if (currentBit === '1') {
            const shiftedM = M.padStart(2 * bits, '0');
            const alignedM = shiftedM.slice(0, -i) + '0'.repeat(i);
            P = addBinary(P, alignedM);
            operation = `Add M (shifted left ${i})`;
        } else {
            operation = 'Skip (bit is 0)';
        }
        
        steps.push({
            step: i + 1,
            bit: currentBit,
            product: P,
            multiplicand: (M + '0'.repeat(i)).padStart(2 * bits, '0'),
            operation: operation
        });
    }
    
    const resultDecimal = parseInt(P, 2);
    
    return {
        decimal: resultDecimal,
        binary: P,
        steps: steps,
        bits: bits,
        headers: ['Step', 'Multiplier Bit', 'Product (P)', 'Multiplicand (M)', 'Operation']
    };
}

function restoringDivision(dividend, divisor) {
    if (divisor === 0) {
        throw new Error('Division by zero is not allowed');
    }
    
    dividend = Math.abs(dividend);
    divisor = Math.abs(divisor);
    
    const bits = Math.max(8, Math.ceil(Math.log2(Math.max(dividend, divisor) + 1)));
    
    let A = '0'.repeat(bits);
    let Q = decimalToBinary(dividend, bits);
    let M = decimalToBinary(divisor, bits);
    let n = bits;
    
    const steps = [];
    steps.push({
        step: 'Initial',
        a: A,
        q: Q,
        m: M,
        operation: 'Initialize',
        sign: '+'
    });
    
    for (let i = 0; i < bits; i++) {
        // Left shift A and Q
        const shifted = leftShift(A, Q);
        A = shifted.a;
        Q = shifted.q;
        
        steps.push({
            step: `${i + 1}a`,
            a: A,
            q: Q,
            m: M,
            operation: 'Left shift A,Q',
            sign: A[0] === '1' ? '-' : '+'
        });
        
        // A = A - M
        A = subtractBinary(A, M);
        
        const isNegative = A[0] === '1';
        
        if (isNegative) {
            // Set Q0 = 0 and restore
            Q = Q.slice(0, -1) + '0';
            steps.push({
                step: `${i + 1}b`,
                a: A,
                q: Q,
                m: M,
                operation: 'A = A - M, Q0 = 0',
                sign: '-'
            });
            
            // Restore A
            A = addBinary(A, M);
            steps.push({
                step: `${i + 1}c`,
                a: A,
                q: Q,
                m: M,
                operation: 'Restore: A = A + M',
                sign: '+'
            });
        } else {
            // Set Q0 = 1
            Q = Q.slice(0, -1) + '1';
            steps.push({
                step: `${i + 1}b`,
                a: A,
                q: Q,
                m: M,
                operation: 'A = A - M, Q0 = 1',
                sign: '+'
            });
        }
    }
    
    const quotient = parseInt(Q, 2);
    const remainder = parseInt(A, 2);
    
    return {
        decimal: quotient,
        binary: Q,
        remainder: remainder,
        remainderBinary: A,
        steps: steps,
        bits: bits,
        headers: ['Step', 'A (Accumulator)', 'Q (Quotient)', 'M (Divisor)', 'Operation', 'Sign']
    };
}

function nonRestoringDivision(dividend, divisor) {
    if (divisor === 0) {
        throw new Error('Division by zero is not allowed');
    }
    
    dividend = Math.abs(dividend);
    divisor = Math.abs(divisor);
    
    const bits = Math.max(8, Math.ceil(Math.log2(Math.max(dividend, divisor) + 1)));
    
    let A = '0'.repeat(bits);
    let Q = decimalToBinary(dividend, bits);
    let M = decimalToBinary(divisor, bits);
    
    const steps = [];
    steps.push({
        step: 'Initial',
        a: A,
        q: Q,
        m: M,
        operation: 'Initialize',
        sign: '+'
    });
    
    for (let i = 0; i < bits; i++) {
        // Left shift A and Q
        const shifted = leftShift(A, Q);
        A = shifted.a;
        Q = shifted.q;
        
        steps.push({
            step: `${i + 1}a`,
            a: A,
            q: Q,
            m: M,
            operation: 'Left shift A,Q',
            sign: A[0] === '1' ? '-' : '+'
        });
        
        const isNegative = A[0] === '1';
        
        if (isNegative) {
            // A = A + M
            A = addBinary(A, M);
            steps.push({
                step: `${i + 1}b`,
                a: A,
                q: Q,
                m: M,
                operation: 'A = A + M (A was negative)',
                sign: A[0] === '1' ? '-' : '+'
            });
        } else {
            // A = A - M
            A = subtractBinary(A, M);
            steps.push({
                step: `${i + 1}b`,
                a: A,
                q: Q,
                m: M,
                operation: 'A = A - M (A was positive)',
                sign: A[0] === '1' ? '-' : '+'
            });
        }
        
        // Set Q0 based on A sign
        if (A[0] === '0') {
            Q = Q.slice(0, -1) + '1';
            steps.push({
                step: `${i + 1}c`,
                a: A,
                q: Q,
                m: M,
                operation: 'Q0 = 1 (A >= 0)',
                sign: '+'
            });
        } else {
            Q = Q.slice(0, -1) + '0';
            steps.push({
                step: `${i + 1}c`,
                a: A,
                q: Q,
                m: M,
                operation: 'Q0 = 0 (A < 0)',
                sign: '-'
            });
        }
    }
    
    // Final correction if A is negative
    if (A[0] === '1') {
        A = addBinary(A, M);
        steps.push({
            step: 'Final',
            a: A,
            q: Q,
            m: M,
            operation: 'Final correction: A = A + M',
            sign: '+'
        });
    }
    
    const quotient = parseInt(Q, 2);
    const remainder = parseInt(A, 2);
    
    return {
        decimal: quotient,
        binary: Q,
        remainder: remainder,
        remainderBinary: A,
        steps: steps,
        bits: bits,
        headers: ['Step', 'A (Accumulator)', 'Q (Quotient)', 'M (Divisor)', 'Operation', 'Sign']
    };
}

// UI Functions
function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    errorElement.textContent = '⚠️ ' + message;
    errorElement.classList.add('show');
}

function hideError() {
    const errorElement = document.getElementById('errorMessage');
    errorElement.classList.remove('show');
}

function showLoading() {
    document.getElementById('loadingOverlay').classList.add('show');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('show');
}

function updateAlgorithmUI() {
    const data = algorithmData[currentAlgorithm];
    document.getElementById('algorithmDescription').textContent = data.description;
    document.getElementById('label1').textContent = data.label1;
    document.getElementById('label2').textContent = data.label2;
}

function displayResults(result) {
    const resultsSection = document.getElementById('resultsSection');
    const decimalResult = document.getElementById('decimalResult');
    const binaryResult = document.getElementById('binaryResult');
    const tableHead = document.getElementById('tableHead');
    const tableBody = document.getElementById('tableBody');
    const bitWidthInfo = document.getElementById('bitWidthInfo');
    const decimalLabel = document.getElementById('decimalLabel');
    
    // Update decimal result
    if (result.remainder !== undefined) {
        decimalResult.textContent = `Q: ${result.decimal}, R: ${result.remainder}`;
        decimalLabel.textContent = 'Quotient & Remainder';
    } else {
        decimalResult.textContent = result.decimal;
        decimalLabel.textContent = 'Result';
    }
    
    // Update binary result
    if (result.remainderBinary !== undefined) {
        binaryResult.textContent = `Q: ${formatBinary(result.binary)}\nR: ${formatBinary(result.remainderBinary)}`;
    } else {
        binaryResult.textContent = formatBinary(result.binary);
    }
    
    // Update bit width info
    bitWidthInfo.textContent = `Using ${result.bits}-bit representation`;
    
    // Update table headers
    tableHead.innerHTML = '<tr>' + 
        result.headers.map(h => `<th>${h}</th>`).join('') + 
        '</tr>';
    
    // Update table body
    tableBody.innerHTML = result.steps.map(step => {
        let row = '<tr>';
        
        if (result.headers.includes('Q0')) {
            // Booth's algorithm
            row += `<td>${step.step}</td>`;
            row += `<td>${step.q0}</td>`;
            row += `<td>${step.q_1}</td>`;
            row += `<td>${step.operation}</td>`;
            row += `<td>${formatBinary(step.a)}</td>`;
            row += `<td>${formatBinary(step.q)}</td>`;
            row += `<td>${step.q1}</td>`;
            row += `<td>${step.count}</td>`;
        } else if (result.headers.includes('Multiplier Bit')) {
            // Shift-add multiplication
            row += `<td>${step.step}</td>`;
            row += `<td>${step.bit}</td>`;
            row += `<td>${formatBinary(step.product)}</td>`;
            row += `<td>${formatBinary(step.multiplicand)}</td>`;
            row += `<td>${step.operation}</td>`;
        } else {
            // Division algorithms
            row += `<td>${step.step}</td>`;
            row += `<td>${formatBinary(step.a)}</td>`;
            row += `<td>${formatBinary(step.q)}</td>`;
            row += `<td>${formatBinary(step.m)}</td>`;
            row += `<td>${step.operation}</td>`;
            row += `<td>${step.sign}</td>`;
        }
        
        row += '</tr>';
        return row;
    }).join('');
    
    // Show results section
    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function calculate() {
    hideError();
    
    const num1 = parseInt(document.getElementById('num1').value);
    const num2 = parseInt(document.getElementById('num2').value);
    
    // Validation
    if (isNaN(num1) || isNaN(num2)) {
        showError('Please enter valid integers for both numbers');
        return;
    }
    
    if ((currentAlgorithm === 'restoring' || currentAlgorithm === 'non-restoring') && num2 === 0) {
        showError('Divisor cannot be zero');
        return;
    }
    
    if (currentAlgorithm === 'shift-add' && (num1 < 0 || num2 < 0)) {
        showError('Shift-Add multiplication requires positive numbers');
        return;
    }
    
    if ((currentAlgorithm === 'restoring' || currentAlgorithm === 'non-restoring') && (num1 < 0 || num2 < 0)) {
        showError('Division algorithms require positive numbers');
        return;
    }
    
    showLoading();
    
    // Simulate processing delay for better UX
    setTimeout(() => {
        try {
            let result;
            
            switch (currentAlgorithm) {
                case 'booth':
                    result = boothsAlgorithm(num1, num2);
                    break;
                case 'shift-add':
                    result = shiftAddMultiplication(num1, num2);
                    break;
                case 'restoring':
                    result = restoringDivision(num1, num2);
                    break;
                case 'non-restoring':
                    result = nonRestoringDivision(num1, num2);
                    break;
            }
            
            displayResults(result);
        } catch (error) {
            showError(error.message);
        } finally {
            hideLoading();
        }
    }, 500);
}

function loadExample() {
    const example = algorithmData[currentAlgorithm].example;
    document.getElementById('num1').value = example.num1;
    document.getElementById('num2').value = example.num2;
}

function reset() {
    document.getElementById('num1').value = '';
    document.getElementById('num2').value = '';
    document.getElementById('resultsSection').style.display = 'none';
    hideError();
}

function copyTable() {
    const table = document.getElementById('stepsTable');
    let text = '';
    
    // Get headers
    const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent);
    text += headers.join('\t') + '\n';
    
    // Get rows
    const rows = table.querySelectorAll('tbody tr');
    rows.forEach(row => {
        const cells = Array.from(row.querySelectorAll('td')).map(td => td.textContent);
        text += cells.join('\t') + '\n';
    });
    
    // Copy to clipboard
    navigator.clipboard.writeText(text).then(() => {
        const copyBtn = document.getElementById('copyBtn');
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<span>✓ Copied!</span>';
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
        }, 2000);
    });
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Tab switching
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentAlgorithm = tab.dataset.algorithm;
            updateAlgorithmUI();
            reset();
        });
    });
    
    // Button events
    document.getElementById('calculateBtn').addEventListener('click', calculate);
    document.getElementById('exampleBtn').addEventListener('click', loadExample);
    document.getElementById('resetBtn').addEventListener('click', reset);
    document.getElementById('copyBtn').addEventListener('click', copyTable);
    
    // Enter key to calculate
    document.getElementById('num1').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') calculate();
    });
    document.getElementById('num2').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') calculate();
    });
    
    // Initialize UI
    updateAlgorithmUI();
});