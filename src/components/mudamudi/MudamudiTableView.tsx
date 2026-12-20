"use client";

import { useEffect, useState } from "react";
import type {
  Mudamudi,
  PerPageOption,
  SortKey,
} from "../../backend/mudamudi/types";

import DesktopTable from "./DesktopTable";
import MobileList from "./MobileList";
import PondokDesktopTable from "./PondokDesktopTable";
import PondokMobileList from "./PondokMobileList";

import { Pagination } from "../common";

type Props = {
  data: Mudamudi[];
  totalCount: number;
  sortIndicator: (key: SortKey) => string;
  toggleSort: (key: SortKey) => void;
  onDetail: (s: Mudamudi) => void;
  onEdit: (s: Mudamudi) => void;
  onDelete: (s: Mudamudi) => void;
  onShowQR: (s: Mudamudi) => void;
  filterKey: string;
  variant?: "umum" | "pondok";
};

const PER_PAGE_OPTIONS: PerPageOption[] = [10, 50, 100];

export default function MudamudiTableView({
  data,
  totalCount,
  sortIndicator,
  toggleSort,
  onDetail,
  onEdit,
  onDelete,
  onShowQR,
  filterKey,
  variant = "umum",
}: Props) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PerPageOption>(10);

  const totalPages = Math.ceil(data.length / itemsPerPage);

  useEffect(() => {
    if (totalPages === 0) {
      setCurrentPage(1);
      return;
    }

    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterKey, variant]);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage]);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = data.slice(startIndex, endIndex);

  function goToPage(page: number) {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  return (
    <div>
      {variant === "pondok" ? (
        <>
          <PondokDesktopTable
            data={paginatedData}
            startIndex={startIndex}
            sortIndicator={sortIndicator}
            toggleSort={toggleSort}
            onDetail={onDetail}
            onEdit={onEdit}
            onDelete={onDelete}
            onShowQR={onShowQR}
          />

          <PondokMobileList
            data={paginatedData}
            startIndex={startIndex}
            onDetail={onDetail}
            onEdit={onEdit}
            onDelete={onDelete}
            onShowQR={onShowQR}
          />
        </>
      ) : (
        <>
          <DesktopTable
            data={paginatedData}
            startIndex={startIndex}
            sortIndicator={sortIndicator}
            toggleSort={toggleSort}
            onDetail={onDetail}
            onEdit={onEdit}
            onDelete={onDelete}
            onShowQR={onShowQR}
          />

          <MobileList
            data={paginatedData}
            startIndex={startIndex}
            onDetail={onDetail}
            onEdit={onEdit}
            onDelete={onDelete}
            onShowQR={onShowQR}
          />
        </>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        itemsPerPage={itemsPerPage}
        perPageOptions={PER_PAGE_OPTIONS}
        onItemsPerPageChange={setItemsPerPage}
        onGoToPage={goToPage}
      />
    </div>
  );
}
