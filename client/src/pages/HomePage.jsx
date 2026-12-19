import { useContext, useEffect, useState } from "react";
import { ChatContext } from "../../context/ChatContext";
import Sidebar from "../components/Sidebar";
import ChatContainer from "../components/ChatContainer";
import RightSidebar from "../components/RightSidebar";

// Layout: mobile = one pane at a time, tablet = list + chat (info as drawer), desktop = three panes
const HomePage = () => {
    const { selectedUser } = useContext(ChatContext);
    const [infoOpen, setInfoOpen] = useState(false);

    // close the info drawer when the conversation changes
    useEffect(() => { setInfoOpen(false); }, [selectedUser?._id]);

    return (
        <div className="h-dvh w-full md:p-4 lg:p-6">
            <div className="glass relative mx-auto grid h-full w-full max-w-[1500px] grid-cols-1 overflow-hidden md:rounded-2xl md:grid-cols-[300px_1fr] lg:grid-cols-[330px_1fr] xl:grid-cols-[330px_1fr_320px]">
                <Sidebar className={selectedUser ? "hidden md:flex" : "flex"} />

                <ChatContainer className={selectedUser ? "flex" : "hidden md:flex"} onToggleInfo={() => setInfoOpen((v) => !v)} />

                {infoOpen && <div className="absolute inset-0 z-20 bg-black/60 xl:hidden" onClick={() => setInfoOpen(false)} aria-hidden="true" />}
                <RightSidebar
                    onClose={() => setInfoOpen(false)}
                    className={infoOpen
                        ? "absolute inset-y-0 right-0 z-30 flex w-[min(340px,100%)] animate-fade-up xl:static xl:w-auto"
                        : "hidden xl:flex"}
                />
            </div>
        </div>
    );
};

export default HomePage;
