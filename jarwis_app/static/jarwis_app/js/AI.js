// Function to send message
async function sendMessage() {
    const userMessage = document.getElementById('chatInput').value.trim();
    if (!userMessage) return;

    // Add user message to UI
    addMessage(userMessage, 'user');

    try {
        const response = await fetch('/api/chat/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMessage, history: conversationHistory })
        });
        const data = await response.json();
        if (data.reply) {
            addMessage(data.reply, 'bot');
        } else {
            addMessage('Error: ' + (data.error || 'Unknown error'), 'bot');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        addMessage('Sorry, something went wrong.', 'bot');
    }
}

// Send button click event
document.getElementById('chatSendBtn').addEventListener('click', sendMessage);

// Enter key event for chat input
document.getElementById('chatInput').addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault(); // Prevent default form submission
        sendMessage();
    }
});

function addMessage(text, sender) {
    const chatHistory = document.getElementById('chatHistory');
    const div = document.createElement('div');
    div.className = `chat-msg ${sender}`;
    div.innerText = text;
    chatHistory.appendChild(div);
    document.getElementById('chatInput').value = '';
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

// Optionally define conversationHistory
let conversationHistory = [];