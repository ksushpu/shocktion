import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useAuctions } from './hooks/useAuctions';
import Header from './components/Header';
import HomeView from './components/HomeView';
import CreateLotView from './components/CreateLotView';
import AuthModal from './components/modals/AuthModal';
import CardModal from './components/modals/CardModal';
import DeleteConfirmModal from './components/modals/DeleteConfirmModal';
import DeleteReasonModal from './components/modals/DeleteReasonModal';
import EditLotModal from './components/modals/EditLotModal';
import AuthRequiredModal from './components/modals/AuthRequiredModal';
import PendingLotModal from './components/modals/PendingLotModal';
import { AUCTION_DURATION_MINUTES } from './utils/constants';
import './App.css';

function AppContent() {
  const { currentUser, isAdmin } = useAuth();
  const {
    auctions,
    pendingAuctions,
    notifications,
    addPendingAuction,
    placeBid,
    approveAuction,
    rejectAuction,
    deleteAuction,
    updateAuction,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
  } = useAuctions(currentUser);

  const [view, setView] = useState('home');
  const [selectedAuction, setSelectedAuction] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [modalState, setModalState] = useState({
    auth: false,
    card: false,
    deleteConfirm: false,
    deleteReason: false,
    edit: false,
    authRequired: false,
    pending: false
  });

  const [pendingDelete, setPendingDelete] = useState({
    id: null,
    isRejection: false,
    authorLogin: null,
    auctionTitle: null
  });

  const openModal = (modalName, mode = null, auctionId = null) => {
    let auction = null;
    if (auctionId) {
      auction = auctions.find(a => a.id === auctionId) || pendingAuctions.find(a => a.id === auctionId);
      setSelectedAuction(auction);
    }
    if (modalName === 'deleteConfirm' && auctionId) {
      setPendingDelete({
        id: auctionId,
        isRejection: false,
        authorLogin: auction?.createdBy || null,
        auctionTitle: auction?.title || null
      });
    }
    if (modalName === 'auth' && mode) setAuthMode(mode);
    setModalState(prev => ({ ...prev, [modalName]: true }));
  };

  const closeModal = (modalName) => {
    setModalState(prev => ({ ...prev, [modalName]: false }));
  };

  // СОЗДАНИЕ ЛОТА (синхронизировано с server.js: /api/lots)
  const handleCreateLot = async (lotData) => {
    if (!currentUser || isAdmin) return;

    const now = new Date();
    const endTime = new Date(now.getTime() + AUCTION_DURATION_MINUTES * 60 * 1000).toISOString();

    const payload = {
      title: lotData.title,
      description: lotData.description,
      startingPrice: Number(lotData.startPrice),
      minBidStep: 50,
      endTime,
      images: [lotData.imageUrl],
    };

    await addPendingAuction(payload);
    setView('home');
  };

  // СТАВКА
  const handleUpdatePrice = async (auctionId, newPrice) => {
    if (!currentUser) {
      setModalState(prev => ({ ...prev, card: false, authRequired: true }));
      return;
    }
    const result = await placeBid(auctionId, newPrice);
    if (!result.success) {
      alert(result.error);
    }
  };

  // АДМИН: Одобрение
  const handleApproveAuction = async (updatedAuction, category) => {
    const success = await approveAuction(updatedAuction, category);
    if (success) {
      closeModal('pending');
    }
  };

  // АДМИН: Отклонение
  const handleRejectAuction = (auctionId) => {
    const auction = pendingAuctions.find(a => a.id === auctionId);
    if (auction) {
      setPendingDelete({
        id: auctionId,
        isRejection: true,
        authorLogin: auction.createdBy,
        auctionTitle: auction.title
      });
      setModalState(prev => ({ ...prev, pending: false, deleteReason: true }));
    }
  };

  // АДМИН: Удаление с причиной
  const handleDeleteWithReason = async (reason) => {
    let result = { success: false, error: 'Неизвестная ошибка' };
    if (pendingDelete.isRejection) {
      const ok = await rejectAuction(pendingDelete.id, reason);
      result = ok ? { success: true } : { success: false, error: 'Не удалось отклонить лот' };
    } else {
      result = await deleteAuction(pendingDelete.id, reason);
    }
    if (!result.success) {
      alert(`Не удалось удалить лот: ${result.error}`);
      return;
    }
    setPendingDelete({ id: null, isRejection: false, authorLogin: null, auctionTitle: null });
    closeModal('deleteReason');
  };

  return (
    <div className="app">
      <Header
        view={view}
        setView={setView}
        openModal={openModal}
        notifications={notifications}
        pendingAuctions={pendingAuctions}
        getUserNotifications={getUserNotifications}
        getUnreadCount={getUnreadCount}
        markAllNotificationsAsRead={markAllNotificationsAsRead}
      />

      <main className="main">
        {view === 'home' && (
          <HomeView
            auctions={auctions} 
            openModal={openModal}
            isAdmin={isAdmin}
            currentUser={currentUser}
          />
        )}
        {view === 'create-lot' && (
          <CreateLotView onCreateLot={handleCreateLot} onCancel={() => setView('home')} />
        )}
      </main>

      <AuthModal 
        isOpen={modalState.auth} 
        onClose={() => closeModal('auth')} 
        initialMode={authMode} 
      />

      <CardModal
        isOpen={modalState.card}
        onClose={() => closeModal('card')}
        auction={selectedAuction}
        onUpdatePrice={handleUpdatePrice} 
      />

      <DeleteConfirmModal
        isOpen={modalState.deleteConfirm}
        onClose={() => closeModal('deleteConfirm')}
        onConfirm={() => {
          setModalState(prev => ({ ...prev, deleteConfirm: false, deleteReason: true }));
        }}
      />

      <DeleteReasonModal
        isOpen={modalState.deleteReason}
        onClose={() => {
          closeModal('deleteReason');
          setPendingDelete({ id: null, isRejection: false });
        }}
        onSubmit={handleDeleteWithReason}
      />

      <EditLotModal
        isOpen={modalState.edit}
        onClose={() => closeModal('edit')}
        auction={selectedAuction}
        onSave={updateAuction}
        onDelete={(id) => {
          setModalState(prev => ({ ...prev, edit: false }));
          setPendingDelete({ id, isRejection: false });
          setModalState(prev => ({ ...prev, deleteConfirm: true }));
        }}
      />

      <AuthRequiredModal
        isOpen={modalState.authRequired}
        onClose={() => closeModal('authRequired')}
        openAuthModal={() => {
          setModalState(prev => ({ ...prev, authRequired: false, auth: true }));
        }}
      />

      <PendingLotModal
        isOpen={modalState.pending}
        onClose={() => closeModal('pending')}
        auction={selectedAuction}
        onApprove={handleApproveAuction}
        onReject={handleRejectAuction}
      />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;