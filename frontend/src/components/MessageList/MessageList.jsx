import { Bot } from "lucide-react";
import ChatMessage from "../ChatMessage/ChatMessage";
import WelcomeScreen from "../WelcomeScreen/WelcomeScreen";
import styles from "./MessageList.module.css";

// The scrolling area with all messages of the open chat
export default function MessageList({
  conversations, // the messages to show
  isLoading, // true only until the first piece of the reply arrives
  messagesEndRef, // used to scroll to the bottom
  isBusy, // true during the whole reply
  onRegenerate,
}) {
  return (
    <div className={styles.messages}>
      {conversations.length === 0 ? (
        <WelcomeScreen />
      ) : (
        conversations.map((msg, index) => {
          // saved messages have number ids; temporary and error ones don't
          const isSaved = typeof msg.id === "number";
          const isLast = index === conversations.length - 1;

          return (
            <ChatMessage
              key={msg.id}
              role={msg.role}
              content={msg.content}
              showActions={isSaved}
              onRegenerate={
                isSaved && isLast && !isBusy ? onRegenerate : undefined
              }
            />
          );
        })
      )}

      {/* bouncing dots */}
      {isLoading && (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingAvatar}>
            <Bot size={18} color="white" />
          </div>
          <div className={styles.loading}>
            <div className={styles.loadingDot}></div>
            <div className={styles.loadingDot}></div>
            <div className={styles.loadingDot}></div>
          </div>
        </div>
      )}

      {/* invisible marker at the bottom to scroll to */}
      <div ref={messagesEndRef} />
    </div>
  );
}
