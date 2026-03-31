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
import FutureLotModal from './components/modals/FutureLotModal';
import './App.css';

function AppContent() {
  const { currentUser, isAdmin } = useAuth();
  const {
    auctions,
    pendingAuctions,
    notifications,
    addPendingAuction,
    approveAuction,
    rejectAuction,
    deleteAuction,
    updateAuction,
    updateAuctionPrice,
    addNotification,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
    getActiveAuctions,
    getFutureAuctions
  } = useAuctions();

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
    pending: false,
    futureLot: false
  });
  const [pendingDelete, setPendingDelete] = useState({
    id: null,
    isRejection: false,
    authorLogin: null,
    auctionTitle: null
  });

  const activeAuctions = getActiveAuctions(isAdmin);
  const futureAuctions = getFutureAuctions();

  const openModal = (modalName, mode = null, auctionId = null) => {
    if (auctionId) {
      let auction = auctions.find(a => a.id === auctionId);
      if (!auction) {
        auction = pendingAuctions.find(a => a.id === auctionId);
      }
      setSelectedAuction(auction);
    }

    if (modalName === 'auth' && mode) {
      setAuthMode(mode);
    }

    setModalState(prev => ({ ...prev, [modalName]: true }));
  };

  const closeModal = (modalName) => {
    setModalState(prev => ({ ...prev, [modalName]: false }));
    setSelectedAuction(null);
  };

  const handleCreateLot = (lotData) => {
    if (!currentUser || isAdmin) return;

    const pendingAuction = {
      title: lotData.title,
      description: lotData.description,
      startPrice: lotData.startPrice,
      imageUrl: lotData.imageUrl,
      createdBy: currentUser.login
    };

    addPendingAuction(pendingAuction);

    addNotification(currentUser.login, "pending_approval", {
      auctionTitle: lotData.title,
      message: `Ваш лот "${lotData.title}" отправлен на модерацию`
    });

    alert("Лот отправлен на модерацию. Вы получите уведомление после решения администратора.");
    setView('home');
  };

  const handleApproveAuction = (updatedAuction, category, publishAt) => {
    const success = approveAuction(updatedAuction, category, publishAt);
    if (success) {
      alert("Лот одобрен и запланирован к публикации!");
      closeModal('pending');
    }
  };

  const handleRejectAuction = (auctionId) => {
    const auction = pendingAuctions.find(a => a.id === auctionId);
    if (auction) {
      setPendingDelete({
        id: auctionId,
        isRejection: true,
        authorLogin: auction.createdBy,
        auctionTitle: auction.title
      });
      closeModal('pending');
      openModal('deleteReason');
    }
  };

  const handleDeleteWithReason = (reason) => {
    if (pendingDelete.isRejection) {
      rejectAuction(pendingDelete.id, reason);
    } else {
      deleteAuction(pendingDelete.id, reason);
    }

    setPendingDelete({ id: null, isRejection: false, authorLogin: null, auctionTitle: null });
    closeModal('deleteReason');
  };

  const handleUpdatePrice = (auctionId, newPrice, bidderLogin) => {
    updateAuctionPrice(auctionId, newPrice, bidderLogin);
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
            activeAuctions={activeAuctions}
            futureAuctions={futureAuctions}
            openModal={openModal}
            isAdmin={isAdmin}
            currentUser={currentUser}
          />
        )}

        {view === 'create-lot' && (
          <CreateLotView
            onCreateLot={handleCreateLot}
            onCancel={() => setView('home')}
          />
        )}
      </main>

      <AuthModal
        isOpen={modalState.auth}
        onClose={() => {
          closeModal('auth');
          setAuthMode('login');
        }}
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
          closeModal('deleteConfirm');
          openModal('deleteReason');
        }}
      />

      <DeleteReasonModal
        isOpen={modalState.deleteReason}
        onClose={() => {
          closeModal('deleteReason');
          setPendingDelete({ id: null, isRejection: false, authorLogin: null, auctionTitle: null });
        }}
        onSubmit={handleDeleteWithReason}
      />

      <EditLotModal
        isOpen={modalState.edit}
        onClose={() => closeModal('edit')}
        auction={selectedAuction}
        onSave={updateAuction}
        onDelete={(id) => {
          closeModal('edit');
          setPendingDelete({ id, isRejection: false, authorLogin: null, auctionTitle: null });
          openModal('deleteConfirm');
        }}
      />

      <AuthRequiredModal
        isOpen={modalState.authRequired}
        onClose={() => closeModal('authRequired')}
        openAuthModal={() => {
          closeModal('authRequired');
          openModal('auth');
        }}
      />

      <PendingLotModal
        isOpen={modalState.pending}
        onClose={() => closeModal('pending')}
        auction={selectedAuction}
        onApprove={handleApproveAuction}
        onReject={handleRejectAuction}
      />

      <FutureLotModal
        isOpen={modalState.futureLot}
        onClose={() => closeModal('futureLot')}
        auction={selectedAuction}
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