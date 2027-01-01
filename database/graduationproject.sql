-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: graduationproject_share
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `activity_logs`
--

DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `actor_type` enum('person','ai') NOT NULL,
  `actor_id` int DEFAULT NULL,
  `type` varchar(30) NOT NULL,
  `action` varchar(50) NOT NULL,
  `item_type` varchar(30) DEFAULT NULL,
  `item_id` varchar(100) DEFAULT NULL,
  `item_title` varchar(255) DEFAULT NULL,
  `item_count` int DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activity_project_date` (`project_id`,`created_at`),
  KEY `idx_activity_project_type` (`project_id`,`type`),
  KEY `idx_activity_actor` (`actor_id`),
  CONSTRAINT `fk_activity_logs_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_activity_logs_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=59 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_logs`
--

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (1,5,'person',10,'requirement','approved','requirement','REQ-001','User login',NULL,'2026-12-10 06:47:44'),(2,5,'person',10,'requirement','rejected','requirement','REQ-001','User login',NULL,'2026-12-10 06:51:04'),(3,5,'person',10,'requirement','edited','requirement','REQ-001','User authentication',NULL,'2026-12-10 07:14:02'),(4,5,'person',10,'requirement','priority-set','requirement','REQ-001','User authentication',NULL,'2026-12-10 07:15:22'),(5,5,'person',10,'requirement','approved','requirement','REQ-001','User authentication',NULL,'2026-12-10 07:16:39'),(6,5,'person',10,'requirement','priority-set','requirement','REQ-001','User authentication',NULL,'2026-12-10 07:17:30'),(7,5,'person',10,'requirement','edited','requirement','REQ-002','Password reset',NULL,'2026-12-11 05:17:18'),(8,5,'person',10,'requirement','edited','requirement','REQ-002','Password reset',NULL,'2026-12-11 05:17:50'),(9,5,'person',10,'requirement','edited','requirement','REQ-002','Password reset',NULL,'2026-12-11 05:19:28'),(10,5,'person',10,'requirement','edited','requirement','REQ-002','Password reset',NULL,'2026-12-11 05:19:36'),(11,5,'person',10,'requirement','edited','requirement','REQ-002','Password reset',NULL,'2026-12-11 05:31:27'),(12,5,'person',10,'requirement','returned-to-review','requirement','REQ-001','User authentication',NULL,'2026-12-11 06:06:22'),(13,5,'person',10,'requirement','approved','requirement','REQ-001','User authentication',NULL,'2026-12-11 06:07:11'),(14,5,'person',10,'requirement','rejected','requirement','REQ-001','User authentication',NULL,'2026-12-11 06:08:54'),(15,5,'person',10,'requirement','returned-to-review','requirement','REQ-001','User authentication',NULL,'2026-12-11 06:09:17'),(16,5,'person',10,'requirement','approved','requirement','REQ-001','User authentication',NULL,'2026-12-11 06:09:53'),(17,5,'person',10,'requirement','finding-resolved','requirement','REQ-002','Password reset',NULL,'2026-12-11 06:21:24'),(18,5,'person',10,'requirement','rewrite-accepted','requirement','REQ-002','Password reset',NULL,'2026-12-11 06:23:09'),(19,5,'person',10,'requirement','rewrite-accepted','requirement','REQ-002','Password reset',NULL,'2026-12-11 06:23:49'),(20,5,'person',10,'scenario','approved','scenario','SC-001','Login with valid credentials',NULL,'2026-12-11 06:31:30'),(21,5,'person',10,'scenario','rejected','scenario','SC-001','Login with valid credentials',NULL,'2026-12-11 06:32:31'),(22,5,'person',10,'scenario','approved','scenario','SC-001','Login with valid credentials',NULL,'2026-12-11 06:33:13'),(23,5,'person',10,'scenario','edited','scenario','SC-001','Login with valid credentials',NULL,'2026-12-11 06:41:41'),(24,5,'person',10,'scenario','returned-to-review','scenario','SC-001','Login with valid credentials',NULL,'2026-12-11 06:43:28'),(25,5,'person',10,'scenario','edited','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:44:26'),(26,5,'person',11,'scenario','edited','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:46:01'),(27,5,'person',10,'scenario','rejected','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:48:08'),(28,5,'person',10,'scenario','edited','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:48:43'),(29,5,'person',10,'scenario','approved','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:49:03'),(30,5,'person',10,'scenario','returned-to-review','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:50:06'),(31,5,'person',10,'scenario','approved','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 06:52:52'),(32,5,'person',10,'scenario','priority-set','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 07:24:25'),(33,5,'person',10,'scenario','returned-to-review','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 07:24:47'),(34,5,'person',10,'scenario','approved','scenario','SC-001','Successful login with valid credentials',NULL,'2026-12-11 07:25:09'),(35,5,'person',10,'requirement','approved','requirement','REQ-002','Password reset',NULL,'2026-12-11 07:36:05'),(36,5,'person',10,'test-case','edited','test-case','TC-001','Verify successful login with valid credentials',NULL,'2026-12-11 07:43:04'),(37,5,'person',10,'test-case','edited','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 07:46:01'),(38,5,'person',10,'test-case','approved','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 07:54:48'),(39,5,'person',10,'test-case','rejected','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 07:55:05'),(40,5,'person',10,'test-case','approved','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 07:55:22'),(41,5,'person',10,'test-case','priority-set','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 08:42:51'),(42,5,'person',10,'test-case','returned-to-review','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 08:45:45'),(43,5,'person',10,'test-case','approved','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 08:52:48'),(44,5,'person',11,'test-case','passed','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 09:27:00'),(45,5,'person',11,'test-case','failed','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-11 09:27:59'),(46,5,'person',11,'test-case','blocked','test-case','TC-002','Verify password reset with a valid email',NULL,'2026-12-11 09:28:46'),(47,5,'person',10,'test-case','failed','test-case','TC-001','Verify login and dashboard access',NULL,'2026-12-12 06:21:37'),(48,5,'person',10,'defect','reported','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:25:14'),(49,5,'person',10,'defect','reported','defect','BUG-003','Incorrect error message during login',NULL,'2026-12-13 04:26:29'),(50,5,'person',11,'defect','reported','defect','BUG-004','Incorrect error message during login',NULL,'2026-12-13 04:29:14'),(51,5,'person',10,'defect','assigned','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:32:05'),(52,5,'person',11,'defect','started-fixing','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:36:49'),(53,5,'person',11,'defect','marked-fixed','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:37:36'),(54,5,'person',10,'defect','marked-invalid','defect','BUG-003','Incorrect error message during login',NULL,'2026-12-13 04:41:03'),(55,5,'person',10,'defect','started-retest','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:42:17'),(56,5,'person',10,'defect','retest-failed','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:46:27'),(57,5,'person',10,'defect','reopened','defect','BUG-003','Incorrect error message during login',NULL,'2026-12-13 04:46:48'),(58,5,'person',10,'defect','retest-passed','defect','BUG-002','Incorrect error message during login',NULL,'2026-12-13 04:47:48');
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `approved_specifications`
--

DROP TABLE IF EXISTS `approved_specifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `approved_specifications` (
  `specification_id` int NOT NULL,
  `approved_by` int NOT NULL,
  `approved_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`specification_id`,`approved_by`),
  KEY `approved_by` (`approved_by`),
  CONSTRAINT `approved_specifications_ibfk_1` FOREIGN KEY (`specification_id`) REFERENCES `specifications` (`id`),
  CONSTRAINT `approved_specifications_ibfk_2` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `approved_specifications`
--

LOCK TABLES `approved_specifications` WRITE;
/*!40000 ALTER TABLE `approved_specifications` DISABLE KEYS */;
INSERT INTO `approved_specifications` VALUES (1,2,'2026-11-26 13:59:40'),(2,2,'2026-11-26 13:59:40'),(3,1,'2026-11-26 13:59:40'),(8,2,'2026-11-26 13:59:40'),(11,3,'2026-11-26 13:59:40'),(15,4,'2026-11-26 13:59:40'),(17,2,'2026-11-26 14:00:45'),(18,2,'2026-11-26 14:00:45'),(19,1,'2026-11-26 14:00:45'),(24,2,'2026-11-26 14:00:45'),(27,3,'2026-11-26 14:00:45'),(31,4,'2026-11-26 14:00:45'),(33,10,'2026-12-11 06:09:53'),(34,10,'2026-12-11 07:36:05');
/*!40000 ALTER TABLE `approved_specifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `declined_specifications`
--

DROP TABLE IF EXISTS `declined_specifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `declined_specifications` (
  `specification_id` int NOT NULL,
  `declined_by` int NOT NULL,
  `declined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `reason` text NOT NULL,
  PRIMARY KEY (`specification_id`,`declined_by`),
  KEY `declined_by` (`declined_by`),
  CONSTRAINT `declined_specifications_ibfk_1` FOREIGN KEY (`specification_id`) REFERENCES `specifications` (`id`),
  CONSTRAINT `declined_specifications_ibfk_2` FOREIGN KEY (`declined_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `declined_specifications`
--

LOCK TABLES `declined_specifications` WRITE;
/*!40000 ALTER TABLE `declined_specifications` DISABLE KEYS */;
INSERT INTO `declined_specifications` VALUES (7,2,'2026-11-26 13:59:40','This feature is outside the current project scope.'),(23,2,'2026-11-26 14:00:45','This feature is outside the current project scope.');
/*!40000 ALTER TABLE `declined_specifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `defect_attachments`
--

DROP TABLE IF EXISTS `defect_attachments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `defect_attachments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `uploaded_by` int NOT NULL,
  `defect_id` int DEFAULT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` int unsigned NOT NULL,
  `mime_type` enum('image/png','image/jpeg','video/mp4','video/webm') NOT NULL,
  `uploaded_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `project_id` (`project_id`),
  KEY `uploaded_by` (`uploaded_by`),
  KEY `defect_id` (`defect_id`),
  CONSTRAINT `defect_attachments_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `defect_attachments_ibfk_2` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`),
  CONSTRAINT `defect_attachments_ibfk_3` FOREIGN KEY (`defect_id`) REFERENCES `defects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `defect_attachments`
--

LOCK TABLES `defect_attachments` WRITE;
/*!40000 ALTER TABLE `defect_attachments` DISABLE KEYS */;
/*!40000 ALTER TABLE `defect_attachments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `defect_notes`
--

DROP TABLE IF EXISTS `defect_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `defect_notes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `defect_id` int NOT NULL,
  `author_id` int DEFAULT NULL,
  `kind` enum('fix','invalid') NOT NULL,
  `note` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_defect_notes_author` (`author_id`),
  KEY `idx_defect_notes_defect` (`defect_id`,`created_at`),
  CONSTRAINT `fk_defect_notes_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_defect_notes_defect` FOREIGN KEY (`defect_id`) REFERENCES `defects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `defect_notes`
--

LOCK TABLES `defect_notes` WRITE;
/*!40000 ALTER TABLE `defect_notes` DISABLE KEYS */;
INSERT INTO `defect_notes` VALUES (1,3,11,'fix','Corrected the login validation logic and updated the error message.','2026-12-13 04:37:36'),(2,4,10,'invalid','Unable to reproduce the reported issue. The application behaves as specified.','2026-12-13 04:41:03');
/*!40000 ALTER TABLE `defect_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `defect_retests`
--

DROP TABLE IF EXISTS `defect_retests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `defect_retests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `defect_id` int NOT NULL,
  `tested_by` int DEFAULT NULL,
  `retest_number` int NOT NULL,
  `outcome` enum('passed','failed') NOT NULL,
  `note` text,
  `tested_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_defect_retest` (`defect_id`,`retest_number`),
  KEY `fk_defect_retests_tester` (`tested_by`),
  CONSTRAINT `fk_defect_retests_defect` FOREIGN KEY (`defect_id`) REFERENCES `defects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_defect_retests_tester` FOREIGN KEY (`tested_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `defect_retests`
--

LOCK TABLES `defect_retests` WRITE;
/*!40000 ALTER TABLE `defect_retests` DISABLE KEYS */;
INSERT INTO `defect_retests` VALUES (1,3,10,1,'failed','The incorrect error message still appears when entering valid credentials.','2026-12-13 04:46:27'),(2,3,10,2,'passed',NULL,'2026-12-13 04:47:48');
/*!40000 ALTER TABLE `defect_retests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `defects`
--

DROP TABLE IF EXISTS `defects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `defects` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `public_id` varchar(30) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `severity` enum('critical','high','medium','low') NOT NULL,
  `priority` enum('critical','high','medium','low') NOT NULL DEFAULT 'medium',
  `status` enum('open','in-progress','fixed','retest','closed','reopened','invalid') NOT NULL DEFAULT 'open',
  `assignee_id` int NOT NULL,
  `reporter_id` int NOT NULL,
  `steps` json NOT NULL,
  `expected` text NOT NULL,
  `actual` text NOT NULL,
  `environment` varchar(255) NOT NULL,
  `test_data` json DEFAULT NULL,
  `source_run_id` int DEFAULT NULL,
  `source_test_case_id` int DEFAULT NULL,
  `source_step` int DEFAULT NULL,
  `due_date` date DEFAULT NULL,
`assigned_by` int DEFAULT NULL,
  `reported_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_defect_public_id` (`project_id`,`public_id`),
  KEY `fk_defects_assignee` (`assignee_id`),
  KEY `fk_defects_assigned_by` (`assigned_by`),
  KEY `fk_defects_reporter` (`reporter_id`),
  KEY `fk_defects_source_run` (`source_run_id`),
  KEY `fk_defects_source_test_case` (`source_test_case_id`),
  CONSTRAINT `fk_defects_assignee` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_defects_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_defects_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_defects_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_defects_source_run` FOREIGN KEY (`source_run_id`) REFERENCES `test_runs` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_defects_source_test_case` FOREIGN KEY (`source_test_case_id`) REFERENCES `test_cases` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `defects`
--

LOCK TABLES `defects` WRITE;
/*!40000 ALTER TABLE `defects` DISABLE KEYS */;
/*!40000 ALTER TABLE `defects` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invitations`
--

DROP TABLE IF EXISTS `invitations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invitations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `public_id` varchar(100) NOT NULL,
  `project_id` int NOT NULL,
  `invited_email` varchar(255) NOT NULL,
  `role` enum('qa-lead','qa-engineer','developer') NOT NULL,
  `invited_by` int NOT NULL,
  `status` enum('pending','accepted','declined') NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `public_id` (`public_id`),
  KEY `fk_invitations_inviter` (`invited_by`),
  KEY `idx_invitations_email_status` (`invited_email`,`status`),
  KEY `idx_invitations_project` (`project_id`,`status`),
  CONSTRAINT `fk_invitations_inviter` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_invitations_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invitations`
--

LOCK TABLES `invitations` WRITE;
/*!40000 ALTER TABLE `invitations` DISABLE KEYS */;
INSERT INTO `invitations` VALUES (1,'inv-852fd12ccb8e868ed72dafe762442c48',5,'test2@example.com','qa-engineer',10,'accepted','2026-12-10 05:14:04'),(2,'inv-4824952d928e10f619045a7da3c2fa75',5,'test3@example.com','developer',10,'declined','2026-12-10 05:21:27');
/*!40000 ALTER TABLE `invitations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `item_history`
--

DROP TABLE IF EXISTS `item_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `item_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `item_type` varchar(30) NOT NULL,
  `item_id` int NOT NULL,
  `actor_type` enum('person','ai') NOT NULL,
  `actor_id` int DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `note` text,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resulting_status` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_item_history_actor` (`actor_id`),
  KEY `idx_item_history_item` (`item_type`,`item_id`),
  KEY `idx_item_history_project` (`project_id`,`created_at`),
  CONSTRAINT `fk_item_history_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_item_history_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=62 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `item_history`
--

LOCK TABLES `item_history` WRITE;
/*!40000 ALTER TABLE `item_history` DISABLE KEYS */;
INSERT INTO `item_history` VALUES (1,5,'requirement',33,'person',10,'approved',NULL,'2026-12-10 06:47:44',NULL),(2,5,'requirement',33,'person',10,'rejected','The requirement needs more information about authentication.','2026-12-10 06:51:04',NULL),(3,5,'requirement',33,'person',10,'edited',NULL,'2026-12-10 07:14:02',NULL),(4,5,'requirement',33,'person',10,'returned-to-review','Returned to review after editing.','2026-12-10 07:14:02',NULL),(5,5,'requirement',33,'person',10,'priority-set','Priority changed from high to critical.','2026-12-10 07:15:22',NULL),(6,5,'requirement',33,'person',10,'approved',NULL,'2026-12-10 07:16:39',NULL),(7,5,'requirement',33,'person',10,'priority-set','Priority changed from critical to medium.','2026-12-10 07:17:30',NULL),(8,5,'requirement',34,'person',10,'edited',NULL,'2026-12-11 05:17:18',NULL),(9,5,'requirement',34,'person',10,'edited',NULL,'2026-12-11 05:17:50',NULL),(10,5,'requirement',34,'person',10,'edited',NULL,'2026-12-11 05:19:28',NULL),(11,5,'requirement',34,'person',10,'edited',NULL,'2026-12-11 05:19:36',NULL),(12,5,'requirement',34,'person',10,'edited',NULL,'2026-12-11 05:31:27',NULL),(13,5,'requirement',33,'person',10,'returned-to-review',NULL,'2026-12-11 06:06:22',NULL),(14,5,'requirement',33,'person',10,'approved',NULL,'2026-12-11 06:07:11',NULL),(15,5,'requirement',33,'person',10,'rejected','Testing return to review.','2026-12-11 06:08:54',NULL),(16,5,'requirement',33,'person',10,'returned-to-review',NULL,'2026-12-11 06:09:17',NULL),(17,5,'requirement',33,'person',10,'approved',NULL,'2026-12-11 06:09:53',NULL),(18,5,'requirement',34,'person',10,'finding-resolved','Finding #1 resolved.','2026-12-11 06:21:24',NULL),(19,5,'requirement',34,'person',10,'rewrite-accepted',NULL,'2026-12-11 06:23:09',NULL),(20,5,'requirement',34,'person',10,'rewrite-accepted',NULL,'2026-12-11 06:23:49',NULL),(21,5,'scenario',1,'person',10,'approved',NULL,'2026-12-11 06:31:30',NULL),(22,5,'scenario',1,'person',10,'rejected','The scenario needs more detailed authentication steps.','2026-12-11 06:32:31',NULL),(23,5,'scenario',1,'person',10,'approved',NULL,'2026-12-11 06:33:13',NULL),(24,5,'scenario',1,'person',10,'edited',NULL,'2026-12-11 06:41:41',NULL),(25,5,'scenario',1,'person',10,'returned-to-review',NULL,'2026-12-11 06:43:28',NULL),(26,5,'scenario',1,'person',10,'edited',NULL,'2026-12-11 06:44:26',NULL),(27,5,'scenario',1,'person',11,'edited',NULL,'2026-12-11 06:46:01',NULL),(28,5,'scenario',1,'person',10,'rejected','The scenario needs further clarification.','2026-12-11 06:48:08',NULL),(29,5,'scenario',1,'person',10,'edited',NULL,'2026-12-11 06:48:43',NULL),(30,5,'scenario',1,'person',10,'returned-to-review','Returned to review after editing.','2026-12-11 06:48:43',NULL),(31,5,'scenario',1,'person',10,'approved',NULL,'2026-12-11 06:49:03',NULL),(32,5,'scenario',1,'person',10,'returned-to-review',NULL,'2026-12-11 06:50:06',NULL),(33,5,'scenario',1,'person',10,'approved',NULL,'2026-12-11 06:52:52',NULL),(34,5,'scenario',1,'person',10,'priority-set','Priority changed from medium to high.','2026-12-11 07:24:25',NULL),(35,5,'scenario',1,'person',10,'returned-to-review',NULL,'2026-12-11 07:24:47',NULL),(36,5,'scenario',1,'person',10,'approved',NULL,'2026-12-11 07:25:09',NULL),(37,5,'requirement',34,'person',10,'approved',NULL,'2026-12-11 07:36:05',NULL),(38,5,'test-case',5,'person',10,'edited',NULL,'2026-12-11 07:43:04',NULL),(39,5,'test-case',5,'person',10,'edited',NULL,'2026-12-11 07:46:01',NULL),(40,5,'test-case',5,'person',10,'approved',NULL,'2026-12-11 07:54:48',NULL),(41,5,'test-case',5,'person',10,'rejected','The test case needs more detailed verification steps.','2026-12-11 07:55:05',NULL),(42,5,'test-case',5,'person',10,'approved',NULL,'2026-12-11 07:55:22',NULL),(43,5,'test-case',5,'person',10,'priority-set','Priority changed from high to critical.','2026-12-11 08:42:51',NULL),(44,5,'test-case',5,'person',10,'returned-to-review',NULL,'2026-12-11 08:45:45',NULL),(45,5,'test-case',5,'person',10,'approved',NULL,'2026-12-11 08:52:48',NULL),(46,5,'test-case',5,'person',11,'passed','Result recorded in Run 1.','2026-12-11 09:27:00',NULL),(47,5,'test-case',5,'person',11,'failed','Result recorded in Run 1.','2026-12-11 09:27:59',NULL),(48,5,'test-case',6,'person',11,'blocked','Result recorded in Run 1.','2026-12-11 09:28:46',NULL),(49,5,'test-case',5,'person',10,'failed','Result recorded in Run 1.','2026-12-12 06:21:37',NULL),(50,5,'defect',2,'person',11,'reported',NULL,'2026-12-12 06:34:58','open'),(51,5,'defect',3,'person',10,'reported',NULL,'2026-12-13 04:25:14','open'),(52,5,'defect',4,'person',10,'reported',NULL,'2026-12-13 04:26:29','open'),(53,5,'defect',5,'person',11,'reported',NULL,'2026-12-13 04:29:14','open'),(54,5,'defect',3,'person',10,'assigned','Assigned to Second User.','2026-12-13 04:32:05','open'),(55,5,'defect',3,'person',11,'started-fixing',NULL,'2026-12-13 04:36:49','in-progress'),(56,5,'defect',3,'person',11,'marked-fixed','Corrected the login validation logic and updated the error message.','2026-12-13 04:37:36','fixed'),(57,5,'defect',4,'person',10,'marked-invalid','Unable to reproduce the reported issue. The application behaves as specified.','2026-12-13 04:41:03','invalid'),(58,5,'defect',3,'person',10,'started-retest',NULL,'2026-12-13 04:42:17','retest'),(59,5,'defect',3,'person',10,'retest-failed','The incorrect error message still appears when entering valid credentials.','2026-12-13 04:46:27','reopened'),(60,5,'defect',4,'person',10,'reopened','The issue was reproduced successfully under the original testing conditions.','2026-12-13 04:46:48','reopened'),(61,5,'defect',3,'person',10,'retest-passed',NULL,'2026-12-13 04:47:48','closed');
/*!40000 ALTER TABLE `item_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jobs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `public_id` varchar(100) NOT NULL,
  `project_id` int NOT NULL,
  `started_by` int NOT NULL,
  `kind` enum('analysis','scenario-generation','test-case-generation') NOT NULL,
  `status` enum('queued','running','done','failed','cancelled') NOT NULL DEFAULT 'queued',
  `current_step` int DEFAULT NULL,
  `steps` json DEFAULT NULL,
  `progress` decimal(4,3) NOT NULL DEFAULT '0.000',
  `error` json DEFAULT NULL,
  `files` json DEFAULT NULL,
  `result` json DEFAULT NULL,
  `started_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `finished_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `public_id` (`public_id`),
  KEY `idx_jobs_project_status` (`project_id`,`status`),
  KEY `idx_jobs_started_by` (`started_by`),
  CONSTRAINT `fk_jobs_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_jobs_started_by` FOREIGN KEY (`started_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
INSERT INTO `jobs` VALUES (1,'job-414b80dfa03ae4a90e6fcc43504ce6ad',5,10,'analysis','cancelled',0,'[{\"label\": \"Reading typed requirements\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Splitting them into requirements\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Checking each one\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Drafting suggested rewrites\", \"detail\": null, \"status\": \"waiting\"}]',0.000,NULL,'[{\"name\": \"Typed requirements\", \"source\": \"typed\", \"documentId\": \"6\"}]',NULL,'2026-12-10 06:13:57','2026-12-10 06:15:08'),(2,'job-be406e5bd82028a4a974065a1af9fa93',5,10,'analysis','cancelled',0,'[{\"label\": \"Reading uploaded files\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Splitting them into requirements\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Checking each one\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Drafting suggested rewrites\", \"detail\": null, \"status\": \"waiting\"}]',0.000,NULL,'[{\"name\": \"test-srs.txt\", \"source\": \"upload\", \"documentId\": \"7\"}]',NULL,'2026-12-10 06:24:03','2026-12-11 08:55:51'),(3,'job-cd898ffe28930295fb1f89105e6eca85',5,10,'scenario-generation','cancelled',0,'[{\"label\": \"Reading approved requirements\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Drafting test scenarios\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Checking scenario coverage\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Saving scenario drafts\", \"detail\": null, \"status\": \"waiting\"}]',0.000,NULL,'[{\"id\": \"REQ-002\", \"title\": \"Password reset\", \"drafted\": 0, \"progress\": \"waiting\"}]',NULL,'2026-12-11 07:36:53','2026-12-11 08:55:51'),(4,'job-96da52938889b264dd65c0fbe9acffc0',5,10,'test-case-generation','cancelled',0,'[{\"label\": \"Reading approved scenarios\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Drafting test cases\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Checking test case coverage\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Saving test case drafts\", \"detail\": null, \"status\": \"waiting\"}]',0.000,NULL,'[{\"id\": \"SC-002\", \"title\": \"Reset password using a valid email\", \"drafted\": 0, \"progress\": \"waiting\"}]',NULL,'2026-12-11 08:53:55','2026-12-11 08:55:51'),(5,'job-0bfb8755271458e488ad97fa3ed04151',5,10,'analysis','queued',0,'[{\"label\": \"Reading uploaded files\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Splitting them into requirements\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Checking each one\", \"detail\": null, \"status\": \"waiting\"}, {\"label\": \"Drafting suggested rewrites\", \"detail\": null, \"status\": \"waiting\"}]',0.000,NULL,'[{\"name\": \"DS_Assignment1.pdf\", \"source\": \"upload\", \"documentId\": \"8\"}]',NULL,'2026-12-13 11:40:42',NULL);
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `project_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `detail` text,
  `actor_type` enum('person','ai') NOT NULL,
  `actor_id` int DEFAULT NULL,
  `target_type` varchar(30) NOT NULL,
  `target_id` varchar(100) DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_notifications_project` (`project_id`),
  KEY `fk_notifications_actor` (`actor_id`),
  KEY `idx_notifications_user_project` (`user_id`,`project_id`,`created_at`),
  KEY `idx_notifications_unread` (`user_id`,`is_read`),
  CONSTRAINT `fk_notifications_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_notifications_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,10,5,'Second User joined the project','Second User accepted your project invitation.','person',11,'members','5',1,'2026-12-10 05:16:08'),(2,11,5,'You have been assigned 1 test case','Run 1: Login regression testing','person',10,'run','1',0,'2026-12-11 09:04:17'),(3,10,5,'You have been assigned 1 test case','Run 1: Login regression testing','person',11,'run','1',0,'2026-12-11 09:10:43'),(4,11,5,'You have been assigned 1 test case','Run 1: Verify password reset with a valid email','person',10,'run','1',0,'2026-12-11 09:19:41'),(5,10,5,'A new defect has been assigned to you','BUG-002: Incorrect error message during login','person',10,'defect','BUG-002',0,'2026-12-13 04:25:14'),(6,10,5,'A new defect has been assigned to you','BUG-003: Incorrect error message during login','person',10,'defect','BUG-003',0,'2026-12-13 04:26:29'),(7,10,5,'A new defect has been assigned to you','BUG-004: Incorrect error message during login','person',11,'defect','BUG-004',0,'2026-12-13 04:29:14'),(8,11,5,'A defect has been assigned to you','BUG-002: Incorrect error message during login','person',10,'defect','BUG-002',0,'2026-12-13 04:32:05'),(9,11,5,'BUG-002 is now in progress','Incorrect error message during login','person',11,'defect','BUG-002',0,'2026-12-13 04:36:49'),(10,10,5,'BUG-002 is ready for retest','Incorrect error message during login','person',11,'defect','BUG-002',0,'2026-12-13 04:37:36'),(11,10,5,'BUG-003 has been marked invalid','Incorrect error message during login','person',10,'defect','BUG-003',0,'2026-12-13 04:41:03'),(12,10,5,'BUG-002 is now in retest','Incorrect error message during login','person',10,'defect','BUG-002',0,'2026-12-13 04:42:17'),(13,11,5,'BUG-002 failed retest and was reopened','Incorrect error message during login','person',10,'defect','BUG-002',0,'2026-12-13 04:46:27'),(14,10,5,'BUG-003 has been reopened','Incorrect error message during login','person',10,'defect','BUG-003',0,'2026-12-13 04:46:48'),(15,10,5,'BUG-002 is closed. TC-002 can be run again.','Verify password reset with a valid email — Run 1','person',10,'defect','BUG-002',0,'2026-12-13 04:47:48');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_hash` (`token_hash`),
  UNIQUE KEY `uq_password_reset_user` (`user_id`),
  KEY `idx_password_reset_user` (`user_id`),
  KEY `idx_password_reset_expiry` (`expires_at`),
  CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_members`
--

DROP TABLE IF EXISTS `project_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_members` (
  `project_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role_id` int NOT NULL,
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`project_id`,`user_id`),
  KEY `user_id` (`user_id`),
  KEY `role_id` (`role_id`),
  CONSTRAINT `project_members_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`),
  CONSTRAINT `project_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `project_members_ibfk_3` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_members`
--

LOCK TABLES `project_members` WRITE;
/*!40000 ALTER TABLE `project_members` DISABLE KEYS */;
INSERT INTO `project_members` VALUES (1,1,4,'2026-11-26 13:26:12'),(1,2,2,'2026-11-26 13:26:12'),(1,3,3,'2026-11-26 13:26:12'),(2,2,4,'2026-11-26 13:26:12'),(2,5,3,'2026-11-26 13:26:12'),(2,6,2,'2026-11-26 13:26:12'),(3,3,4,'2026-11-26 13:26:12'),(4,4,4,'2026-11-26 13:26:12'),(4,7,3,'2026-11-26 13:26:12'),(4,8,2,'2026-11-26 13:26:12'),(5,10,4,'2026-12-10 04:47:17'),(5,11,3,'2026-12-10 05:16:08'),(6,10,4,'2026-12-10 05:09:37');
/*!40000 ALTER TABLE `project_members` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projects`
--

DROP TABLE IF EXISTS `projects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `projects` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `type` enum('solo','team') NOT NULL,
  `created_by` int NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `target_date` date DEFAULT NULL,
  `environments` json DEFAULT NULL,
  `rules` json DEFAULT NULL,
  `ai_settings` json DEFAULT NULL,
  `language` varchar(2) NOT NULL DEFAULT 'en',
  `stage` enum('getting-started','reviewing-requirements','designing-tests','running-tests','fixing-defects','closing-defects') NOT NULL DEFAULT 'getting-started',
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `projects_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projects`
--

LOCK TABLES `projects` WRITE;
/*!40000 ALTER TABLE `projects` DISABLE KEYS */;
INSERT INTO `projects` VALUES (1,'AI QA Platform','AI-powered software testing platform','team',1,'2026-11-26 13:26:04',NULL,NULL,NULL,NULL,'en','getting-started'),(2,'Student Management System','University student management application','team',2,'2026-11-26 13:26:04',NULL,NULL,NULL,NULL,'en','getting-started'),(3,'Personal Portfolio','Personal portfolio website','solo',3,'2026-11-26 13:26:04',NULL,NULL,NULL,NULL,'en','getting-started'),(4,'E-Commerce Website','Online shopping platform','team',4,'2026-11-26 13:26:04',NULL,NULL,NULL,NULL,'en','getting-started'),(5,'Test Project','Testing project creation.','solo',10,'2026-12-10 04:47:17',NULL,'[\"Testing, Chrome\", \"Testing, Firefox\"]','{\"engineersReportDefects\": true}',NULL,'en','getting-started'),(6,'Test Team Project','Testing project invitations.','team',10,'2026-12-10 05:09:37',NULL,NULL,NULL,NULL,'en','getting-started');
/*!40000 ALTER TABLE `projects` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `requirement_findings`
--

DROP TABLE IF EXISTS `requirement_findings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `requirement_findings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `requirement_id` int NOT NULL,
  `finding_number` int NOT NULL,
  `kind` enum('ambiguous','missing-information','contradiction') NOT NULL,
  `description` text NOT NULL,
  `phrase` text,
  `related_requirement_id` int DEFAULT NULL,
  `is_resolved` tinyint(1) NOT NULL DEFAULT '0',
  `resolved_by` int DEFAULT NULL,
  `resolved_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_requirement_finding` (`requirement_id`,`finding_number`),
  KEY `fk_findings_related_requirement` (`related_requirement_id`),
  KEY `fk_findings_resolved_by` (`resolved_by`),
  CONSTRAINT `fk_findings_related_requirement` FOREIGN KEY (`related_requirement_id`) REFERENCES `specifications` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_findings_requirement` FOREIGN KEY (`requirement_id`) REFERENCES `specifications` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_findings_resolved_by` FOREIGN KEY (`resolved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `requirement_findings`
--

LOCK TABLES `requirement_findings` WRITE;
/*!40000 ALTER TABLE `requirement_findings` DISABLE KEYS */;
INSERT INTO `requirement_findings` VALUES (1,34,1,'ambiguous','The meaning of secure is not clearly defined.','secure email link',NULL,1,10,'2026-12-11 06:23:09','2026-12-11 05:18:47');
/*!40000 ALTER TABLE `requirement_findings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (3,'Developer'),(4,'Project Manager'),(2,'QA Engineer'),(1,'QA Lead'),(5,'Solo Project Manager');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `scenarios`
--

DROP TABLE IF EXISTS `scenarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `scenarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `requirement_id` int NOT NULL,
  `public_id` varchar(30) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `precondition` text,
  `type` enum('positive','negative') NOT NULL,
  `status` enum('pending-review','approved','rejected') NOT NULL DEFAULT 'pending-review',
  `priority` enum('critical','high','medium','low') DEFAULT NULL,
  origin enum('ai','person') NOT NULL DEFAULT 'ai',
  `test_data` json DEFAULT NULL,
  `rejection_reason` text,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `assignee_id` int DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `assigned_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_scenario_public_id` (`project_id`,`public_id`),
  KEY `fk_scenarios_requirement` (`requirement_id`),
  KEY `assignee_id` (`assignee_id`),
  KEY `assigned_by` (`assigned_by`),
  CONSTRAINT `fk_scenarios_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_scenarios_requirement` FOREIGN KEY (`requirement_id`) REFERENCES `specifications` (`id`) ON DELETE CASCADE,
  CONSTRAINT `scenarios_ibfk_1` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `scenarios_ibfk_2` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `scenarios`
--

LOCK TABLES `scenarios` WRITE;
/*!40000 ALTER TABLE `scenarios` DISABLE KEYS */;
INSERT INTO `scenarios` VALUES (1,5,33,'SC-001','Successful login with valid credentials','Verify that a registered user can sign in and access the dashboard using valid credentials.','A registered and active user account exists.','positive','approved','high','ai','[{\"label\": \"Email\", \"value\": \"test@example.com\"}, {\"label\": \"Password\", \"value\": \"ExamplePassword123\"}]',NULL,'2026-12-10 07:28:44','2026-12-12 05:49:12',NULL,NULL,NULL),(2,5,34,'SC-002','Reset password using a valid email','Verify that a registered user can request a password reset.','A registered user account exists.','positive','approved','high','ai','[{\"label\": \"Email\", \"value\": \"test@example.com\"}]',NULL,'2026-12-11 08:53:40','2026-12-12 05:49:12',NULL,NULL,NULL);
/*!40000 ALTER TABLE `scenarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `specifications`
--

DROP TABLE IF EXISTS `specifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `specifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `srs_document_id` int DEFAULT NULL,
  `description` text NOT NULL,
  `original_text` text,
  `category` varchar(50) NOT NULL,
  `type` varchar(50) DEFAULT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'pending',
  `priority` varchar(20) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `public_id` varchar(30) NOT NULL,
  `assignee_id` int DEFAULT NULL,
  `origin` enum('ai','person') DEFAULT NULL,
  `confidence` decimal(4,3) DEFAULT NULL,
  `source_section` varchar(255) DEFAULT NULL,
  `source_page` int DEFAULT NULL,
  `rewrite_text` text,
  `rejection_reason` text,
  `decided_by` int DEFAULT NULL,
  `decided_at` datetime DEFAULT NULL,
  `project_id` int NOT NULL,
  `added_by` int DEFAULT NULL,
  `added_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` date DEFAULT NULL,
  `assigned_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_specification_public_id` (`project_id`,`public_id`),
  KEY `srs_document_id` (`srs_document_id`),
  KEY `fk_specifications_assignee` (`assignee_id`),
  KEY `fk_specifications_decided_by` (`decided_by`),
  KEY `fk_specifications_added_by` (`added_by`),
  KEY `assigned_by` (`assigned_by`),
  CONSTRAINT `fk_specifications_added_by` FOREIGN KEY (`added_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_specifications_assignee` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_specifications_decided_by` FOREIGN KEY (`decided_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_specifications_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `specifications_ibfk_1` FOREIGN KEY (`srs_document_id`) REFERENCES `srs_documents` (`id`),
  CONSTRAINT `specifications_ibfk_2` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `specifications`
--

LOCK TABLES `specifications` WRITE;
/*!40000 ALTER TABLE `specifications` DISABLE KEYS */;
INSERT INTO `specifications` VALUES (1,1,'Users shall be able to register using an email address.',NULL,'Functional','Requirement','approved','high',NULL,'REQ-001',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(2,1,'Users shall be able to log in using their credentials.',NULL,'Functional','Requirement','approved','high',NULL,'REQ-002',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(3,1,'The system shall hash passwords before storing them.',NULL,'Security','Requirement','approved','high',NULL,'REQ-003',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(4,1,'The system shall generate test scenarios from uploaded SRS files.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-004',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(5,1,'The system shall support PDF document uploads.',NULL,'Functional','Requirement','pending','medium',NULL,'REQ-005',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(6,1,'The system response time should be below two seconds.',NULL,'Performance','Non-Functional','pending','medium',NULL,'REQ-006',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(7,1,'The system shall support dark mode.',NULL,'UI','Requirement','declined','low',NULL,'REQ-007',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(8,2,'Administrators shall be able to add new students.',NULL,'Functional','Requirement','approved','high',NULL,'REQ-001',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,2,'2026-11-26 13:58:52',NULL,NULL),(9,2,'Students shall be able to view their grades.',NULL,'Functional','Requirement','pending','medium',NULL,'REQ-002',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,2,'2026-11-26 13:58:52',NULL,NULL),(10,2,'The system shall back up student records daily.',NULL,'Security','Non-Functional','pending','high',NULL,'REQ-003',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,2,'2026-11-26 13:58:52',NULL,NULL),(11,3,'The portfolio shall display the users projects.',NULL,'Functional','Requirement','approved','medium',NULL,'REQ-001',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,3,3,'2026-11-26 13:58:52',NULL,NULL),(12,3,'The website shall be responsive on mobile devices.',NULL,'UI','Non-Functional','pending','high',NULL,'REQ-002',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,3,3,'2026-11-26 13:58:52',NULL,NULL),(13,4,'Customers shall be able to add products to a shopping cart.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-001',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,4,'2026-11-26 13:58:52',NULL,NULL),(14,4,'Customers shall be able to complete online payments.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-002',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,4,'2026-11-26 13:58:52',NULL,NULL),(15,4,'The website shall encrypt sensitive customer information.',NULL,'Security','Non-Functional','approved','high',NULL,'REQ-003',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,4,'2026-11-26 13:58:52',NULL,NULL),(16,5,'The AI service shall analyze uploaded requirements.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-008',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(17,1,'Users shall be able to register using an email address.',NULL,'Functional','Requirement','approved','high',NULL,'REQ-009',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(18,1,'Users shall be able to log in using their credentials.',NULL,'Functional','Requirement','approved','high',NULL,'REQ-010',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(19,1,'The system shall hash passwords before storing them.',NULL,'Security','Requirement','approved','high',NULL,'REQ-011',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(20,1,'The system shall generate test scenarios from uploaded SRS files.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-012',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(21,1,'The system shall support PDF document uploads.',NULL,'Functional','Requirement','pending','medium',NULL,'REQ-013',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(22,1,'The system response time should be below two seconds.',NULL,'Performance','Non-Functional','pending','medium',NULL,'REQ-014',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(23,1,'The system shall support dark mode.',NULL,'UI','Requirement','declined','low',NULL,'REQ-015',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(24,2,'Administrators shall be able to add new students.',NULL,'Functional','Requirement','approved','high',NULL,'REQ-004',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,2,'2026-11-26 13:58:52',NULL,NULL),(25,2,'Students shall be able to view their grades.',NULL,'Functional','Requirement','pending','medium',NULL,'REQ-005',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,2,'2026-11-26 13:58:52',NULL,NULL),(26,2,'The system shall back up student records daily.',NULL,'Security','Non-Functional','pending','high',NULL,'REQ-006',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,2,'2026-11-26 13:58:52',NULL,NULL),(27,3,'The portfolio shall display the users projects.',NULL,'Functional','Requirement','approved','medium',NULL,'REQ-003',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,3,3,'2026-11-26 13:58:52',NULL,NULL),(28,3,'The website shall be responsive on mobile devices.',NULL,'UI','Non-Functional','pending','high',NULL,'REQ-004',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,3,3,'2026-11-26 13:58:52',NULL,NULL),(29,4,'Customers shall be able to add products to a shopping cart.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-004',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,4,'2026-11-26 13:58:52',NULL,NULL),(30,4,'Customers shall be able to complete online payments.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-005',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,4,'2026-11-26 13:58:52',NULL,NULL),(31,4,'The website shall encrypt sensitive customer information.',NULL,'Security','Non-Functional','approved','high',NULL,'REQ-006',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,4,'2026-11-26 13:58:52',NULL,NULL),(32,5,'The AI service shall analyze uploaded requirements.',NULL,'Functional','Requirement','pending','high',NULL,'REQ-016',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-11-26 13:58:52',NULL,NULL),(33,NULL,'The system shall allow registered users to sign in using a valid email address and password.',NULL,'Authentication','functional','approved','medium','User authentication','REQ-001',10,'person',NULL,'Authentication',NULL,NULL,NULL,10,'2026-12-11 06:09:53',5,10,'2026-12-11 04:24:07',NULL,NULL),(34,NULL,'The system shall allow registered users to reset their password using a single-use email link that expires after 15 minutes.','The system shall allow users to reset their password.','Authentication','functional','approved','medium','Password reset','REQ-002',NULL,'person',NULL,'Authentication',NULL,NULL,NULL,10,'2026-12-11 07:36:05',5,10,'2026-12-11 05:17:00',NULL,NULL);
/*!40000 ALTER TABLE `specifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `srs_document_users`
--

DROP TABLE IF EXISTS `srs_document_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `srs_document_users` (
  `user_id` int NOT NULL,
  `srs_document_id` int NOT NULL,
  PRIMARY KEY (`user_id`,`srs_document_id`),
  KEY `srs_document_id` (`srs_document_id`),
  CONSTRAINT `srs_document_users_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `srs_document_users_ibfk_2` FOREIGN KEY (`srs_document_id`) REFERENCES `srs_documents` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `srs_document_users`
--

LOCK TABLES `srs_document_users` WRITE;
/*!40000 ALTER TABLE `srs_document_users` DISABLE KEYS */;
INSERT INTO `srs_document_users` VALUES (1,1),(2,1),(3,1),(1,2),(2,2),(3,3),(4,4),(1,5);
/*!40000 ALTER TABLE `srs_document_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `srs_documents`
--

DROP TABLE IF EXISTS `srs_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `srs_documents` (
  `id` int NOT NULL AUTO_INCREMENT,
  `created_by` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `file_path` varchar(500) DEFAULT NULL,
  `content` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `project_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  KEY `fk_srs_documents_project` (`project_id`),
  CONSTRAINT `fk_srs_documents_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `srs_documents_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `srs_documents`
--

LOCK TABLES `srs_documents` WRITE;
/*!40000 ALTER TABLE `srs_documents` DISABLE KEYS */;
INSERT INTO `srs_documents` VALUES (1,1,'AI QA Platform Requirements',NULL,'The system shall generate test cases automatically from SRS documents.','2026-11-26 13:58:52','2026-12-13 12:14:24',1),(2,2,'Student Management Requirements',NULL,'The system shall allow administrators to manage student records.','2026-11-26 13:58:52','2026-12-13 12:14:24',2),(3,3,'Portfolio Requirements',NULL,'The website shall display projects and personal information.','2026-11-26 13:58:52','2026-12-04 18:01:31',3),(4,4,'E-Commerce Requirements',NULL,'The system shall allow customers to browse and purchase products.','2026-11-26 13:58:52','2026-12-13 12:14:24',4),(5,1,'AI Integration Requirements',NULL,'The system shall integrate with an AI service to analyze requirements.','2026-11-26 13:58:52','2026-12-04 18:01:31',1),(6,10,'Typed requirements',NULL,'The system shall allow users to reset their password.\nThe system shall lock accounts after five failed login attempts.\nThe system shall respond within two seconds.','2026-12-10 06:13:57','2026-12-10 06:13:57',5),(7,10,'test-srs.txt',NULL,NULL,'2026-12-10 06:24:03','2026-12-13 12:14:24',5),(8,10,'DS_Assignment1.pdf',NULL,NULL,'2026-12-13 11:40:42','2026-12-13 12:14:24',5);
/*!40000 ALTER TABLE `srs_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_cases`
--

DROP TABLE IF EXISTS `test_cases`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_cases` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `scenario_id` int NOT NULL,
  `public_id` varchar(30) NOT NULL,
  `title` varchar(255) NOT NULL,
  `type` enum('normal','wrong-input','limit') NOT NULL,
  `status` enum('pending-review','approved','rejected') NOT NULL DEFAULT 'pending-review',
  `priority` enum('critical','high','medium','low') DEFAULT NULL,
  origin enum('ai','person') NOT NULL DEFAULT 'ai',
  `precondition` text,
  `test_data` json DEFAULT NULL,
  `steps` json NOT NULL,
  `rejection_reason` text,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `assignee_id` int DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `assigned_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_test_case_public_id` (`project_id`,`public_id`),
  KEY `fk_test_cases_scenario` (`scenario_id`),
  KEY `assignee_id` (`assignee_id`),
  KEY `assigned_by` (`assigned_by`),
  CONSTRAINT `fk_test_cases_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_test_cases_scenario` FOREIGN KEY (`scenario_id`) REFERENCES `scenarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `test_cases_ibfk_1` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `test_cases_ibfk_2` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_cases`
--

LOCK TABLES `test_cases` WRITE;
/*!40000 ALTER TABLE `test_cases` DISABLE KEYS */;
INSERT INTO `test_cases` VALUES (5,5,1,'TC-001','Verify login and dashboard access','normal','approved','critical','ai','A registered user account exists.','[{\"label\": \"Email\", \"value\": \"test@example.com\"}]','[{\"n\": 1, \"action\": \"Open the login page.\", \"expected\": \"The login page is displayed.\"}, {\"n\": 2, \"action\": \"Enter valid credentials.\", \"expected\": \"The credentials are accepted.\"}, {\"n\": 3, \"action\": \"Click the login button.\", \"expected\": \"The user reaches the dashboard.\"}]',NULL,'2026-12-11 07:38:34','2026-12-12 05:49:12',NULL,NULL,NULL),(6,5,2,'TC-002','Verify password reset with a valid email','normal','approved','high','ai','A registered user account exists.','[{\"label\": \"Email\", \"value\": \"test@example.com\"}]','[{\"n\": 1, \"action\": \"Open the password reset page.\", \"expected\": \"The password reset page appears.\"}, {\"n\": 2, \"action\": \"Enter a registered email address.\", \"expected\": \"The email address is accepted.\"}, {\"n\": 3, \"action\": \"Submit the password reset request.\", \"expected\": \"A password reset email is sent.\"}]',NULL,'2026-12-11 09:10:19','2026-12-12 05:49:12',NULL,NULL,NULL),(7,5,2,'TC-003','Temporary pending test case','normal','pending-review','medium','ai',NULL,NULL,'[{\"n\": 1, \"action\": \"Open the page.\", \"expected\": \"The page appears.\"}]',NULL,'2026-12-11 09:11:46','2026-12-12 05:49:12',NULL,NULL,NULL);
/*!40000 ALTER TABLE `test_cases` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_evidence`
--

DROP TABLE IF EXISTS `test_evidence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_evidence` (
  `id` int NOT NULL AUTO_INCREMENT,
  `run_entry_id` int NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` int unsigned NOT NULL,
  `mime_type` enum('image/png','image/jpeg') NOT NULL,
  `uploaded_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_test_evidence_run_entry` (`run_entry_id`),
  CONSTRAINT `fk_test_evidence_run_entry` FOREIGN KEY (`run_entry_id`) REFERENCES `test_run_entries` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_evidence`
--

LOCK TABLES `test_evidence` WRITE;
/*!40000 ALTER TABLE `test_evidence` DISABLE KEYS */;
/*!40000 ALTER TABLE `test_evidence` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_run_entries`
--

DROP TABLE IF EXISTS `test_run_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_run_entries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `run_id` int NOT NULL,
  `test_case_id` int NOT NULL,
  `assignee_id` int DEFAULT NULL,
  `result` enum('not-run','passed','failed','blocked') NOT NULL DEFAULT 'not-run',
  `environment` varchar(255) DEFAULT NULL,
  `step_results` json DEFAULT NULL,
  `blocked_step` int DEFAULT NULL,
  `blocked_reason` enum('environment-down','test-data-missing','blocked-by-defect','depends-on-test','other') DEFAULT NULL,
  `blocked_details` text,
  `blocked_defect_id` int DEFAULT NULL,
  `recorded_by` int DEFAULT NULL,
  `recorded_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `due_date` date DEFAULT NULL,
  `assigned_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_run_test_case` (`run_id`,`test_case_id`),
  KEY `fk_run_entries_test_case` (`test_case_id`),
  KEY `fk_run_entries_recorded_by` (`recorded_by`),
  KEY `idx_run_entries_assignee` (`assignee_id`),
  KEY `idx_run_entries_result` (`result`),
  KEY `fk_run_entries_blocked_defect` (`blocked_defect_id`),
  KEY `assigned_by` (`assigned_by`),
  CONSTRAINT `fk_run_entries_assignee` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_run_entries_blocked_defect` FOREIGN KEY (`blocked_defect_id`) REFERENCES `defects` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_run_entries_recorded_by` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_run_entries_run` FOREIGN KEY (`run_id`) REFERENCES `test_runs` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_run_entries_test_case` FOREIGN KEY (`test_case_id`) REFERENCES `test_cases` (`id`) ON DELETE CASCADE,
  CONSTRAINT `test_run_entries_ibfk_1` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_run_entries`
--

LOCK TABLES `test_run_entries` WRITE;
/*!40000 ALTER TABLE `test_run_entries` DISABLE KEYS */;
INSERT INTO `test_run_entries` VALUES (4,4,5,11,'failed','Testing, Chrome','[{\"n\": 1, \"actual\": null, \"result\": \"passed\"}, {\"n\": 2, \"actual\": \"Valid credentials were rejected.\", \"result\": \"failed\"}, {\"n\": 3, \"actual\": null, \"result\": \"not-run\"}]',NULL,NULL,NULL,NULL,10,'2026-12-12 06:21:37','2026-12-11 09:04:17','2026-12-12 06:21:37',NULL,NULL),(5,4,6,10,'blocked','Testing, Chrome','[{\"n\": 1, \"actual\": null, \"result\": \"passed\"}, {\"n\": 2, \"actual\": null, \"result\": \"blocked\"}, {\"n\": 3, \"actual\": null, \"result\": \"not-run\"}]',2,'blocked-by-defect','Blocked by the reported defect.',3,11,'2026-12-11 09:28:46','2026-12-11 09:10:43','2026-12-13 04:47:08',NULL,NULL);
/*!40000 ALTER TABLE `test_run_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `test_runs`
--

DROP TABLE IF EXISTS `test_runs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `test_runs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `run_number` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `environment` varchar(255) NOT NULL,
  `status` enum('active','closed') NOT NULL DEFAULT 'active',
  `started_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `closed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_run_number` (`project_id`,`run_number`),
  CONSTRAINT `fk_test_runs_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `test_runs`
--

LOCK TABLES `test_runs` WRITE;
/*!40000 ALTER TABLE `test_runs` DISABLE KEYS */;
INSERT INTO `test_runs` VALUES (4,5,1,'Login regression testing','Testing, Chrome','active','2026-12-11 09:04:17',NULL);
/*!40000 ALTER TABLE `test_runs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_notification_settings`
--

DROP TABLE IF EXISTS `user_notification_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_notification_settings` (
  `user_id` int NOT NULL,
  `email_settings` json NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_notification_settings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_notification_settings`
--

LOCK TABLES `user_notification_settings` WRITE;
/*!40000 ALTER TABLE `user_notification_settings` DISABLE KEYS */;
INSERT INTO `user_notification_settings` VALUES (10,'{\"fix-closed\": true, \"run-started\": true, \"test-failed\": true, \"retest-ready\": true, \"member-joined\": true, \"analysis-ready\": false, \"tests-assigned\": true, \"defect-assigned\": false, \"defect-reopened\": true, \"review-decision\": true, \"fix-failed-retest\": true}','2026-12-13 06:33:21');
/*!40000 ALTER TABLE `user_notification_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `session_version` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

CREATE TABLE `user_profile_photos` (
  `user_id` int NOT NULL,
  `photo_path` varchar(255) NOT NULL,
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `project_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `context_type` varchar(20) NOT NULL DEFAULT 'project',
  `context_id` varchar(30) DEFAULT NULL,
  `body` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_messages_context` (`project_id`,`context_type`,`context_id`,`id`),
  KEY `idx_project_messages_sender` (`sender_id`),
  CONSTRAINT `fk_project_messages_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `user_presence` (
  `user_id` int NOT NULL,
  `status` enum('available','busy','away','do-not-disturb') NOT NULL DEFAULT 'available',
  `last_seen_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_user_presence_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `direct_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `recipient_id` int NOT NULL,
  `body` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `read_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_direct_messages_conversation` (`project_id`,`sender_id`,`recipient_id`,`id`),
  KEY `idx_direct_messages_inbox` (`project_id`,`recipient_id`,`sender_id`,`read_at`),
  CONSTRAINT `fk_direct_messages_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_direct_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_direct_messages_recipient` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'John','Smith','john@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(2,'Sarah','Johnson','sarah@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(3,'Michael','Brown','michael@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(4,'Emily','Davis','emily@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(5,'David','Wilson','david@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(6,'Olivia','Taylor','olivia@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(7,'James','Anderson','james@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(8,'Sophia','Thomas','sophia@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(9,'Demo','User','demo9@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(10,'Updated','User','test@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(11,'Second','User','test2@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(12,'Third','User','test3@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0),(13,'Compatibility','Test','compatibility@example.com','$2y$10$iY/8fxHvN9OUbtELEpgTFucwwRUWVIjJlQZ..0iBYnyExMbDuD8B2',0);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-13 12:16:45
