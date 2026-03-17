import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useAuctions } from './hooks/useAuctions';
import { formatPrice } from './utils/helpers';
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
import './App.css';

function AppContent() {
  const { currentUser, isAdmin } = useAuth();
  const {
    auctions,
    setAuctions,
    pendingAuctions,
    notifications,
    addPendingAuction,
    approveAuction,
    rejectAuction,
    deleteAuction,
    updateAuction,
    addNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
    getActiveAuctions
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
    pending: false
  });
  const [pendingDelete, setPendingDelete] = useState({
    id: null,
    isRejection: false,
    authorLogin: null,
    auctionTitle: null
  });

  const activeAuctions = getActiveAuctions(isAdmin);

  const openModal = (modalName, mode = null, auctionId = null) => {
    console.log('Opening modal:', modalName, 'with auctionId:', auctionId, 'mode:', mode);

    if (auctionId) {
      // Ищем лот сначала в активных, потом в ожидающих
      let auction = auctions.find(a => a.id === auctionId);
      if (!auction) {
        auction = pendingAuctions.find(a => a.id === auctionId);
      }
      console.log('Found auction:', auction);
      setSelectedAuction(auction);
    }

    if (modalName === 'auth' && mode) {
      setAuthMode(mode);
    }

    setModalState(prev => ({ ...prev, [modalName]: true }));
  };

  // ОПРЕДЕЛЯЕМ ФУНКЦИЮ closeModal
  const closeModal = (modalName) => {
    console.log('Closing modal:', modalName);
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

  const handleApproveAuction = (updatedAuction, category) => {
    console.log('handleApproveAuction called with:', updatedAuction, category);

    const success = approveAuction(updatedAuction, category);
    console.log('approveAuction result:', success);

    if (success) {
      console.log('Auction approved successfully');
      alert("Лот успешно опубликован!");
      closeModal('pending');
    } else {
      console.log('Failed to approve auction');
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

  // Функция для обновления цены лота (для ставок)
  const handleUpdatePrice = (auctionId, newPrice, bidderLogin) => {
    setAuctions(prevAuctions =>
      prevAuctions.map(auction =>
        auction.id === auctionId
          ? {
            ...auction,
            startPrice: newPrice,
            highestBidder: bidderLogin, // Сохраняем имя последнего ставившего
            lastBidTime: Date.now() // Сохраняем время последней ставки
          }
          : auction
      )
    );

    // Здесь НЕ отправляем уведомление автору
    // Уведомление придет только когда аукцион закончится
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
            auctions={activeAuctions}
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

      {/* Модальные окна */}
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