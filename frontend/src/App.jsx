import { useState, useEffect, useRef } from "react";
import axios from "axios";
import Sidebar from "./components/Sidebar/Sidebar";
import ChatHeader from "./components/ChatHeader/ChatHeader";
import MessageList from "./components/MessageList/MessageList";
import ChatInput from "./components/ChatInput/ChatInput";
import streamReply from "./utils/streamReply";
import "./App.css";

// uses the deployed backend if set, otherwise your local one
const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:4000"}/api/chat`;

// App holds all the state and passes it down to the components
function App({ user, onLogout }) {
  const [conversations, setConversations] = useState([]); // sidebar list
  const [activeId, setActiveId] = useState(null); // null = new chat
  const [search, setSearch] = useState(""); // text in the search bar
  const [messages, setMessages] = useState([]); // messages of the open chat
  const [isLoading, setIsLoading] = useState(false); // a reply is in progress
  const messagesEndRef = useRef(null);
  const latestChatRef = useRef(null); // chat the user picked last
  const requestIdRef = useRef(null); // reply being generated, used by stop

  // load the sidebar on page load, and again when the search text changes
  useEffect(() => {
    let ignore = false; // set when this search is out of date

    // wait until typing pauses for 300ms before asking the server
    const timer = setTimeout(() => {
      axios
        .get(`${API_URL}/conversations`, { params: { search } })
        .then((res) => !ignore && setConversations(res.data.data))
        .catch((error) => console.error("Error fetching chats:", error));
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [search]);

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
            setMessages((prev) => [
              ...prev.filter((m) => m.id !== tempReplyId),
              bubble,
            ]);
            return;
          }

          // "done": the reply is saved (complete, or partial after a stop)
          const { conversation, userMessage, assistantMessage } = event.data;
          latestChatRef.current = conversation.id;
          setActiveId(conversation.id);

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
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    const oldReply = messages.at(-1);
    requestIdRef.current = crypto.randomUUID();
    setIsLoading(true);

    // replaces the content of the last reply on screen
    const updateReply = (content) =>
      setMessages((prev) =>
        prev.map((m) => (m.id === oldReply.id ? { ...m, content } : m)),
      );
    updateReply("");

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

  const handleRename = async (id, title) => {
    try {
      const res = await axios.patch(`${API_URL}/conversations/${id}`, {
        title,
      });
      // swap in the renamed chat, keeping the order
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? res.data.data : c)),
      );
    } catch (error) {
      console.error("Error renaming chat:", error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (id === activeId) handleNewChat(); // the open chat was deleted
    } catch (error) {
      console.error("Error deleting chat:", error);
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
        user={user}
        onLogout={onLogout}
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelect}
        onNewChat={handleNewChat}
        disabled={isLoading}
        search={search}
        onSearch={setSearch}
        onRename={handleRename}
        onDelete={handleDelete}
      />

      <main className="chat">
        <ChatHeader />
        <MessageList
          conversations={messages}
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
