import { useState, useEffect, useRef } from "react";
import axios from "axios";
import Sidebar from "./components/Sidebar/Sidebar";
import ChatHeader from "./components/ChatHeader/ChatHeader";
import MessageList from "./components/MessageList/MessageList";
import ChatInput from "./components/ChatInput/ChatInput";
import streamReply from "./utils/streamReply";
import "./App.css";

const API_URL = "http://localhost:4000/api/chat";

// App holds all the state and passes it down to the components
function App() {
  const [conversations, setConversations] = useState([]); // sidebar list
  const [activeId, setActiveId] = useState(null); // open chat; null = new chat
  const [messages, setMessages] = useState([]); // messages of the open chat
  const [isLoading, setIsLoading] = useState(false); // a reply is in progress

  // refs keep a value between renders without causing a re-render
  const messagesEndRef = useRef(null);
  const latestChatRef = useRef(null); // chat the user picked last
  const requestIdRef = useRef(null); // reply being generated, used by stop

  // load the sidebar once, when the page opens
  useEffect(() => {
    axios
      .get(`${API_URL}/conversations`)
      .then((res) => setConversations(res.data.data))
      .catch((error) => console.error("Error fetching chats:", error));
  }, []);

  // keep the newest message in view
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // nothing is saved until the first question is answered
  const handleNewChat = () => {
    latestChatRef.current = null;
    setActiveId(null);
    setMessages([]);
  };

  // opens a chat from the sidebar
  const handleSelect = async (id) => {
    latestChatRef.current = id;
    setActiveId(id);
    setMessages([]);
    try {
      const res = await axios.get(`${API_URL}/conversations/${id}/messages`);
      // ignore a slow response if another chat was picked meanwhile
      if (latestChatRef.current === id) setMessages(res.data.data);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  // adds an error bubble (shown on screen only, never saved)
  const showError = (error) => {
    console.error(error);
    setMessages((prev) => [
      ...prev,
      {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: error.message || "There was an error generating a response.",
      },
    ]);
  };

  const handleSendMessage = async (question) => {
    // temporary ids until the database gives us real ones
    const tempUserId = `temp-user-${Date.now()}`;
    const tempReplyId = `temp-reply-${Date.now()}`;
    requestIdRef.current = crypto.randomUUID();

    // show the question immediately
    setMessages((prev) => [
      ...prev,
      { id: tempUserId, role: "user", content: question },
    ]);
    setIsLoading(true);

    let reply = ""; // grows as chunks arrive

    try {
      await streamReply(
        `${API_URL}/messages`,
        { question, conversationId: activeId, requestId: requestIdRef.current },
        (event) => {
          if (event.type === "chunk") {
            reply += event.text;
            const bubble = {
              id: tempReplyId,
              role: "assistant",
              content: reply,
            };
            // replace the previous version of the bubble with the longer one
            setMessages((prev) => [
              ...prev.filter((m) => m.id !== tempReplyId),
              bubble,
            ]);
            return;
          }

          // "done": the reply is saved (complete, or partial after a stop)
          const { conversation, userMessage, assistantMessage } = event.data;
          latestChatRef.current = conversation.id;
          setActiveId(conversation.id); // a new chat gets its id here

          // swap the temporary messages for the saved ones
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== tempUserId && m.id !== tempReplyId),
            userMessage,
            assistantMessage,
          ]);

          // move this chat to the top of the sidebar
          setConversations((prev) => [
            conversation,
            ...prev.filter((c) => c.id !== conversation.id),
          ]);
        },
      );
    } catch (error) {
      showError(error);
    } finally {
      setIsLoading(false); // runs after success and after errors
    }
  };

  const handleRegenerate = async () => {
    const oldReply = messages.at(-1); // the last message on screen
    requestIdRef.current = crypto.randomUUID();
    setIsLoading(true);

    // replaces the content of the last reply on screen
    const updateReply = (content) =>
      setMessages((prev) =>
        prev.map((m) => (m.id === oldReply.id ? { ...m, content } : m)),
      );
    updateReply(""); // clear it while the new one arrives

    let reply = "";

    try {
      await streamReply(
        `${API_URL}/conversations/${activeId}/regenerate`,
        { requestId: requestIdRef.current },
        (event) => {
          if (event.type === "chunk") {
            reply += event.text;
            updateReply(reply);
          } else {
            updateReply(event.data.assistantMessage.content);
          }
        },
      );
    } catch (error) {
      updateReply(oldReply.content); // the database still has the old reply
      showError(error);
    } finally {
      setIsLoading(false);
    }
  };

  // only asks the server to stop; the open stream then finishes normally
  const handleStop = () => {
    axios
      .post(`${API_URL}/requests/${requestIdRef.current}/stop`)
      .catch((error) => console.error("Error stopping reply:", error));
  };

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelect}
        onNewChat={handleNewChat}
        disabled={isLoading}
      />

      <main className="chat">
        <ChatHeader />
        <MessageList
          conversations={messages}
          // dots show only until the reply bubble appears
          isLoading={isLoading && messages.at(-1)?.role === "user"}
          messagesEndRef={messagesEndRef}
          isBusy={isLoading}
          onRegenerate={handleRegenerate}
        />
        <ChatInput
          handleSendMessage={handleSendMessage}
          isLoading={isLoading}
          onStop={handleStop}
        />
      </main>
    </div>
  );
}

export default App;
